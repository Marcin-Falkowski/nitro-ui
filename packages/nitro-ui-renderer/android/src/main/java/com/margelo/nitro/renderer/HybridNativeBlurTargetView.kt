package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.graphics.drawable.Drawable
import android.os.Build
import android.view.View
import android.view.ViewGroup
import androidx.annotation.RequiresApi

class HybridNativeBlurTargetView
private constructor(
  override val nativeState: ViewState,
) : HybridNativeBlurTargetViewSpec(), NativeView, ViewOperations by nativeState {
  init {
    nativeState.bind(this)
  }

  companion object : HybridNativeBlurTargetViewSpec.Companion {
    override fun constructor(): HybridNativeBlurTargetView {
      return HybridNativeBlurTargetView(ViewState(BlurTargetGroup(AndroidHost.context)))
    }
  }
}

internal class BlurTargetGroup(context: Context) : NitroViewGroup(context) {
  var drawingRevision: Int = 0
    private set

  /** Layer chains shared by the uniform blur views over this view, by radius in pixels. */
  private val sharedBackdrops = HashMap<Float, SharedBackdrop>()

  /** The chain that uniform blur views of `radius` over this view share, hosted in `parent`'s overlay. */
  internal fun sharedBackdrop(radius: Float, parent: ViewGroup): SharedBackdrop {
    val current = sharedBackdrops[radius]
    if (current != null && current.host === parent) return current
    // This view moved to another parent. Its blur views leave the old chain on their next frame.
    current?.release()
    return SharedBackdrop(this, radius, parent).also { sharedBackdrops[radius] = it }
  }

  /** Called by a shared backdrop that lost its last member. */
  internal fun forgetSharedBackdrop(radius: Float, backdrop: SharedBackdrop) {
    if (sharedBackdrops[radius] === backdrop) sharedBackdrops.remove(radius)
  }

  /** CPU blurs shared by the uniform blur views over this view that take the CPU path, by radius in pixels. */
  private val sharedCpuBackdrops = HashMap<Float, SharedCpuBackdrop>()

  /** The CPU blur that uniform blur views of `radius` over this view share, in `parent`'s coordinates. */
  internal fun sharedCpuBackdrop(radius: Float, parent: ViewGroup): SharedCpuBackdrop {
    val current = sharedCpuBackdrops[radius]
    if (current != null && current.host === parent) return current
    current?.release()
    return SharedCpuBackdrop(this, radius, parent).also { sharedCpuBackdrops[radius] = it }
  }

  /** Called by a shared CPU blur that lost its last member. */
  internal fun forgetSharedCpuBackdrop(radius: Float, backdrop: SharedCpuBackdrop) {
    if (sharedCpuBackdrops[radius] === backdrop) sharedCpuBackdrops.remove(radius)
  }

  private var underlayRevision = -1
  private var underlayParent: java.lang.ref.WeakReference<android.view.ViewParent>? = null
  private var underlay = 0

  /**
   * The colour that captures of this view start from, see [BackdropUnderlay]. It is resolved again only after a
   * background colour changed somewhere or this view moved to another parent.
   */
  val underlayColor: Int
    get() {
      val currentParent = parent
      if (underlayRevision != BackdropUnderlay.revision || underlayParent?.get() !== currentParent) {
        underlayRevision = BackdropUnderlay.revision
        underlayParent = currentParent?.let { java.lang.ref.WeakReference(it) }
        underlay = BackdropUnderlay.resolve(this)
      }
      return underlay
    }

  override fun onDescendantInvalidated(child: View, target: View) {
    drawingRevision++
    super.onDescendantInvalidated(child, target)
  }

  override fun invalidateDrawable(drawable: Drawable) {
    drawingRevision++
    super.invalidateDrawable(drawable)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    drawingRevision++
    super.onLayout(changed, l, t, r, b)
  }

  @get:RequiresApi(31)
  val sourceNode: RenderNode by lazy {
    RenderNode("Nitro blur source").apply { setClipToBounds(false) }
  }

  init {
    setWillNotDraw(false)
  }

  override fun draw(canvas: Canvas) {
    if (Build.VERSION.SDK_INT < 31 || !canvas.isHardwareAccelerated || width == 0 || height == 0) {
      super.draw(canvas)
      return
    }
    // Both the original view and the blur use the same display list, including its child nodes.
    val source = sourceNode
    source.setPosition(0, 0, width, height)
    val recording = source.beginRecording()
    try {
      super.draw(recording)
    } finally {
      source.endRecording()
    }
    canvas.drawRenderNode(source)
  }

  override fun onDetachedFromWindow() {
    if (Build.VERSION.SDK_INT >= 31) {
      sourceNode.discardDisplayList()
      invalidate()
    }
    super.onDetachedFromWindow()
  }
}
