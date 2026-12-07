package com.margelo.nitro.renderer

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.view.View
import java.lang.ref.WeakReference
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.roundToInt

/**
 * Captures the backdrop with a software canvas and blurs it on the UI thread before the frame draws. The
 * fallback where the GPU paths cannot run: a canvas without hardware acceleration, a layer chain that does not
 * fit into textures, a scaled or rotated blur view where layers would draw it, or [AndroidHost.disableLayerBlur].
 */
internal class CpuBackdropRenderer {
  private val transform = Matrix()
  private val previousTransform = Matrix()
  private val inverse = Matrix()
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
  private val destination = RectF()
  private val sourceBounds = RectF()
  private var previousSource: WeakReference<BlurTargetGroup>? = null
  private var previousRevision = 0
  private var previousAlpha = 1f
  private var frame: Frame? = null

  /** Drops the output. Returns whether there was one. */
  fun clear(): Boolean {
    val hadOutput = frame?.hasOutput == true
    previousSource = null
    frame = null
    return hadOutput
  }

  /** Captures and blurs the source again when it changed. Returns whether the blur view must draw again. */
  fun update(source: BlurTargetGroup, blur: View, parameters: BackdropParameters): Boolean {
    if (!backdropTransform(source, blur, transform, inverse)) return clear()
    val previous = frame
    val alphaChanged = previousAlpha != source.alpha
    previousAlpha = source.alpha
    if (previous?.parameters == parameters && previousSource?.get() === source &&
        previousRevision == source.drawingRevision && previousTransform == transform) {
      return alphaChanged
    }
    previousSource = WeakReference(source)
    previousRevision = source.drawingRevision
    previousTransform.set(transform)
    val next = if (previous?.parameters == parameters) previous else Frame(parameters)
    frame = next
    sourceBounds.set(0f, 0f, source.width.toFloat(), source.height.toFloat())
    if (transform.mapRect(sourceBounds)) {
      next.sourceBounds.set(sourceBounds)
    } else {
      next.sourceBounds.setEmpty()
    }
    val canvas = next.canvas
    next.capture.eraseColor(Color.TRANSPARENT)
    val save = canvas.save()
    try {
      canvas.translate(next.padding.toFloat(), next.padding.toFloat())
      canvas.scale(1f / next.scale, 1f / next.scale)
      canvas.concat(transform)
      source.draw(canvas)
    } catch (error: IllegalArgumentException) {
      // A software canvas cannot draw hardware-only bitmap resources.
      if (error.message?.contains("hardware bitmap", ignoreCase = true) != true) throw error
      next.hasOutput = false
      return previous?.hasOutput == true
    } finally {
      canvas.restoreToCount(save)
    }
    next.applyBlur()
    return true
  }

  fun draw(canvas: Canvas, parameters: BackdropParameters) {
    val frame = frame ?: return
    if (!frame.hasOutput || frame.parameters != parameters) return
    val source = previousSource?.get() ?: return
    paint.alpha = (source.alpha * 255).roundToInt()
    val offset = frame.padding * frame.scale
    destination.set(-offset, -offset, frame.width * frame.scale - offset, frame.height * frame.scale - offset)
    canvas.drawBitmap(frame.output, null, destination, paint)
  }

  private class Frame(val parameters: BackdropParameters) {
    private val downscale = backdropDownscale(parameters.maximumRadius)
    private val reach = 3f * backdropSigma(parameters.maximumRadius, downscale)
    val scale = maxOf(2f, (maxOf(parameters.width, parameters.height) + reach * 2f) / 320f)
    val padding = ceil(reach / scale).toInt()
    val width = ceil(parameters.width / scale).toInt() + padding * 2
    val height = ceil(parameters.height / scale).toInt() + padding * 2
    val capture: Bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val output: Bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(capture)
    var hasOutput = false
    val sourceBounds = RectF()
    private val vertical = parameters.axis == BlurAxis.VERTICAL
    private val extent = if (vertical) parameters.height else parameters.width
    private val startSigma = backdropSigma(parameters.start, downscale)
    private val endSigma = backdropSigma(parameters.end, downscale)
    private val sigmas = FloatArray(if (vertical) height else width) { coordinate ->
      val fraction = ((coordinate + 0.5f - padding) * scale / extent).coerceIn(0f, 1f)
      (startSigma + (endSigma - startSigma) * fraction) / scale
    }

    fun applyBlur() {
      // Only extend edges at or beyond the visible blur. Keep actual transparency inside it.
      var sides = 0
      if (!sourceBounds.isEmpty) {
        if (sourceBounds.left <= 0f) sides = sides or 1
        if (sourceBounds.top <= 0f) sides = sides or 2
        if (sourceBounds.right >= parameters.width) sides = sides or 4
        if (sourceBounds.bottom >= parameters.height) sides = sides or 8
      }
      BackdropBoxBlur.filter(
        capture,
        output,
        sigmas,
        vertical,
        ceil(sourceBounds.left / scale).toInt() + padding,
        ceil(sourceBounds.top / scale).toInt() + padding,
        floor(sourceBounds.right / scale).toInt() + padding,
        floor(sourceBounds.bottom / scale).toInt() + padding,
        sides,
      )
      hasOutput = true
    }
  }
}
