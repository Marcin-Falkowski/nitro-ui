package com.margelo.nitro.renderer

import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.view.View
import android.view.ViewGroup
import java.lang.ref.WeakReference
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.roundToInt

/**
 * One CPU blur for every uniform blur view over the same source with the same radius whose own transform is
 * a translation, the counterpart of [SharedBackdrop] on the CPU path. The software capture walks the whole
 * source each time, so per view it cost as much as a capture for the whole union. The union of the views'
 * areas is captured and blurred once per change instead, at the scale that one view of the union's size would
 * use, and each view draws its part of the output with its own offset and clip.
 *
 * Views that are scaled or rotated keep a [CpuBackdropRenderer] of their own, and so does a draw into a software
 * canvas.
 */
internal class SharedCpuBackdrop(source: BlurTargetGroup, private val radius: Float, val host: ViewGroup) {
  private val source = WeakReference(source)
  private val members = ArrayList<WeakReference<View>>()
  private val area = RectF()
  private val memberArea = RectF()
  private val sourceToHost = Matrix()
  private val captured = Matrix()
  private val capturedArea = RectF()
  private val sourceBounds = RectF()
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
  private val destination = RectF()
  private val part = Rect()
  private var revision = 0
  private var alpha = 1f
  private var underlay = 0
  private var frame: CpuBlurFrame? = null

  fun join(member: View) {
    if (members.none { it.get() === member }) members += WeakReference(member)
  }

  /** Removes a member. The last one releases the bitmaps. */
  fun leave(member: View) {
    members.removeAll { it.get().let { view -> view == null || view === member } }
    if (members.isNotEmpty()) return
    frame = null
    source.get()?.forgetSharedCpuBackdrop(radius, this)
  }

  /** Drops the bitmaps and every member, for example when the source moved to another parent. */
  fun release() {
    members.clear()
    frame = null
  }

  /**
   * Captures and blurs the union of the members' areas again when the source or the members changed, and
   * invalidates the members when the output changed.
   */
  fun update(source: BlurTargetGroup, parameters: BackdropParameters) {
    area.setEmpty()
    var count = 0
    for (reference in members) {
      val member = reference.get() ?: continue
      val x = member.left + member.translationX
      val y = member.top + member.translationY
      memberArea.set(x, y, x + member.width, y + member.height)
      area.union(memberArea)
      count++
    }
    if (area.isEmpty) return
    sourceToHost.setTranslate(source.left.toFloat(), source.top.toFloat())
    sourceToHost.preConcat(source.matrix)
    val current = frame
    val nextUnderlay = source.underlayColor
    // Over an opaque underlay the source's opacity is part of the capture.
    if (current != null && revision == source.drawingRevision && captured == sourceToHost && capturedArea == area &&
        underlay == nextUnderlay && (nextUnderlay == 0 || alpha == source.alpha)) {
      if (alpha != source.alpha) {
        alpha = source.alpha
        invalidateMembers()
      }
      return
    }
    alpha = source.alpha
    underlay = nextUnderlay
    revision = source.drawingRevision
    captured.set(sourceToHost)
    capturedArea.set(area)

    // Room for members that move relative to each other, so that the bitmaps are not allocated again on every
    // frame. A single member keeps the exact size, as on a view's own CPU blur.
    val slack = if (count > 1) SLACK else 1
    val width = ceil(area.width() / slack).toInt() * slack
    val height = ceil(area.height() / slack).toInt() * slack
    val scale = CpuBlurFrame.scaleFor(parameters.maximumRadius, width, height)
    val previous = current?.parameters
    val next = if (current != null && previous != null && previous.width == width && previous.height == height && previous.axis == parameters.axis &&
        previous.start == parameters.start && previous.end == parameters.end && current.scale == scale) {
      current
    } else {
      CpuBlurFrame(BackdropParameters(parameters.axis, parameters.start, parameters.end, width, height), scale)
    }
    frame = next
    sourceBounds.set(0f, 0f, source.width.toFloat(), source.height.toFloat())
    sourceToHost.mapRect(sourceBounds)
    sourceBounds.offset(-area.left, -area.top)
    next.sourceBounds.set(sourceBounds)

    val canvas = next.canvas
    next.capture.eraseColor(underlay)
    next.opaque = underlay != 0
    val save = canvas.save()
    val drawn = try {
      canvas.translate(next.padding.toFloat(), next.padding.toFloat())
      canvas.scale(1f / next.scale, 1f / next.scale)
      canvas.translate(-area.left, -area.top)
      canvas.concat(sourceToHost)
      drawCapture(canvas, source, next.opaque)
    } finally {
      canvas.restoreToCount(save)
    }
    if (!drawn) {
      next.hasOutput = false
      invalidateMembers()
      return
    }
    next.applyBlur(area.width(), area.height())
    invalidateMembers()
  }

  private fun invalidateMembers() {
    for (reference in members) reference.get()?.invalidate()
  }

  private companion object {
    /** The union's bitmaps grow and shrink in steps of this many pixels. */
    const val SLACK = 64
  }

  /** The offset of the shared area from `member`. It changes when the member moves within an unchanged area. */
  fun offsetX(member: View): Float = capturedArea.left - member.left - member.translationX

  fun offsetY(member: View): Float = capturedArea.top - member.top - member.translationY

  /** Draws the blurred backdrop in `member`'s coordinates. */
  fun draw(canvas: Canvas, member: View) {
    val frame = frame ?: return
    if (!frame.hasOutput) return
    val source = source.get() ?: return
    paint.alpha = if (frame.opaque) 255 else (source.alpha * 255).roundToInt()
    // Only the member's part of the output, with a texel around it for the filtering.
    val scale = frame.scale
    val memberX = -offsetX(member)
    val memberY = -offsetY(member)
    part.set(
      (floor(memberX / scale).toInt() + frame.padding - 1).coerceIn(0, frame.width),
      (floor(memberY / scale).toInt() + frame.padding - 1).coerceIn(0, frame.height),
      (ceil((memberX + member.width) / scale).toInt() + frame.padding + 1).coerceIn(0, frame.width),
      (ceil((memberY + member.height) / scale).toInt() + frame.padding + 1).coerceIn(0, frame.height),
    )
    if (part.isEmpty) return
    destination.set(
      (part.left - frame.padding) * scale - memberX,
      (part.top - frame.padding) * scale - memberY,
      (part.right - frame.padding) * scale - memberX,
      (part.bottom - frame.padding) * scale - memberY,
    )
    canvas.drawBitmap(frame.output, part, destination, paint)
  }
}
