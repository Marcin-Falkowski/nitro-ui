package com.margelo.nitro.renderer

import android.view.MotionEvent
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ScrollViewKeyboardDismissDispatchTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private val viewport = 300.0
  private lateinit var nativeView: NitroScrollView

  @Before fun attachHost() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(root)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
  }

  @After fun detachHost() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private fun mountShortContent(onDrag: Boolean) {
    val scrollView = HybridScrollView.constructor()
    scrollView.keyboardDismissMode = if (onDrag) KeyboardDismissMode.ON_DRAG else KeyboardDismissMode.NONE
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, viewport, 100.0))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    nativeView = scrollView.nativeState.view as NitroScrollView
  }

  private fun dispatch(action: Int, x: Float, y: Float): Boolean {
    val event = MotionEvent.obtain(0L, 0L, action, x, y, 0)
    val handled = nativeView.dispatchTouchEvent(event)
    event.recycle()
    return handled
  }

  @Test fun shortContentBlankSpaceDownIsHandledByCurrentHost() {
    mountShortContent(onDrag = false)
    assertTrue(dispatch(MotionEvent.ACTION_DOWN, 200f, 200f))
  }

  @Test fun shortContentTapStaysNonScrollingWithOnDragEnabled() {
    mountShortContent(onDrag = true)
    assertTrue(dispatch(MotionEvent.ACTION_DOWN, 200f, 200f))
    assertTrue(dispatch(MotionEvent.ACTION_UP, 200f, 200f))
    assertFalse(nativeView.canScrollVertically(1))
    assertFalse(nativeView.canScrollVertically(-1))
  }
}
