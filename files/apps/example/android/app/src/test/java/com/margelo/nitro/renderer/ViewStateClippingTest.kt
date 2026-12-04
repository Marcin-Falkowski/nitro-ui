package com.margelo.nitro.renderer

import android.content.Context
import android.os.Build
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [Build.VERSION_CODES.S])
class ViewStateClippingTest {
  private val context: Context
    get() = ApplicationProvider.getApplicationContext()

  private class BoundOwner(override val nativeState: ViewState) : HybridViewSpec, NativeView {
    override val parent: HybridViewSpec?
      get() = null
    override val layoutNodePtr: Long
      get() = nativeState.layoutNodePtr
    override val safeAreaInsets: EdgeInsets
      get() = EdgeInsets(0.0, 0.0, 0.0, 0.0)
    override var opacity: Double
      get() = nativeState.opacity
      set(value) {
        nativeState.opacity = value
      }
    override var borderWidth: Double?
      get() = nativeState.borderWidth
      set(value) {
        nativeState.borderWidth = value
      }
    override val borderColor: Double?
      get() = nativeState.borderColor
    override val backgroundColor: Double?
      get() = nativeState.backgroundColor
    override var cornerRadius: Double
      get() = nativeState.cornerRadius
      set(value) {
        nativeState.cornerRadius = value
      }
    override var clipsToBounds: Boolean
      get() = nativeState.clipsToBounds
      set(value) {
        nativeState.clipsToBounds = value
      }
    override var isUserInteractionEnabled: Boolean
      get() = nativeState.isUserInteractionEnabled
      set(value) {
        nativeState.isUserInteractionEnabled = value
      }
    override fun setBackgroundColor(color: Double?) = nativeState.setBackgroundColor(color)
    override fun setHidden(hidden: Boolean) = nativeState.setHidden(hidden)
    override fun setBorderColor(color: Double?) = nativeState.setBorderColor(color)
    override fun setFrame(frame: Frame) = nativeState.setFrame(frame)
    override fun addChild(child: HybridViewSpec) = nativeState.addChild(child)
    override fun insertChild(child: HybridViewSpec, index: Double) = nativeState.insertChild(child, index)
    override fun removeChild(child: HybridViewSpec) = nativeState.removeChild(child)
    override fun setGestureRecognizers(gestureRecognizers: Array<HybridGestureRecognizerSpec>?) =
      nativeState.setGestureRecognizers(gestureRecognizers)
    override fun animate(duration: Double, curve: AnimationCurve, animations: com.margelo.nitro.core.Callback<() -> Unit>) =
      nativeState.animate(duration, curve, animations)
    override fun animateSpring(
      duration: Double,
      dampingRatio: Double,
      animations: com.margelo.nitro.core.Callback<() -> Unit>,
    ) = nativeState.animateSpring(duration, dampingRatio, animations)
    override fun update() = nativeState.afterUpdate()
  }

  private fun bind(state: ViewState) {
    state.bind(BoundOwner(state))
  }

  @Test
  fun overflowHiddenClipsZeroRadiusFrameLayout() {
    val view = FrameLayout(context)
    val state = ViewState(view)
    bind(state)
    state.clipsToBounds = true
    state.cornerRadius = 0.0

    state.afterUpdate()

    assertTrue(view.clipToOutline)
    assertTrue(view.clipChildren)
  }

  @Test
  fun overflowVisibleDoesNotClipOutline() {
    val view = FrameLayout(context)
    val state = ViewState(view)
    bind(state)
    state.clipsToBounds = false
    state.cornerRadius = 12.0

    state.afterUpdate()

    assertFalse(view.clipToOutline)
    assertFalse(view.clipChildren)
  }

  @Test
  fun plainViewsAlsoRespectOverflowHiddenWithoutRadius() {
    val view = View(context)
    val state = ViewState(view)
    bind(state)
    state.clipsToBounds = true
    state.cornerRadius = 0.0

    state.afterUpdate()

    assertTrue(view.clipToOutline)
  }
}
