package com.margelo.nitro.renderer

import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.widget.EditText
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import java.time.Duration
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class KeyboardDismissModeTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private val viewport = 300.0
  private val drag = 200f
  private val offsets = mutableListOf<Point>()
  private lateinit var scrollView: HybridScrollView
  private lateinit var edit: EditText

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

  private fun idle(ms: Long = 16) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))

  private fun mount(mode: KeyboardDismissMode, contentWidth: Double = viewport, contentHeight: Double = 900.0) {
    // A decoy takes focus if clearFocus asks the root to refocus, so the input cannot get it back.
    val decoy = View(activity)
    decoy.isFocusable = true
    decoy.isFocusedByDefault = true
    root.addView(decoy, FrameLayout.LayoutParams(10, 10))
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, contentWidth, contentHeight))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    scrollView.setOnScroll(Callback.native { event: ScrollEvent -> offsets += event.contentOffset })
    scrollView.keyboardDismissMode = mode
    edit = EditText(activity)
    root.addView(edit, FrameLayout.LayoutParams(400, 100))
    idle()
    focusInput()
  }

  private fun focusInput() {
    edit.requestFocus()
    idle()
    assertTrue("Precondition: the input must be focused, current focus is ${activity.currentFocus}", edit.isFocused)
  }

  private fun dragBy(x: Float, y: Float) {
    val view = scrollView.nativeState.view
    val density = scrollView.nativeState.density
    val start = (viewport / 2).toFloat()
    val down = SystemClock.uptimeMillis()
    val moves = 10
    val rests = 20
    val frame = 16L
    fun send(action: Int, step: Int) {
      val progress = minOf(step, moves).toFloat() / moves
      val event = MotionEvent.obtain(down, down + step * frame, action, (start + x * progress) * density, (start + y * progress) * density, 0)
      view.dispatchTouchEvent(event)
      event.recycle()
    }
    send(MotionEvent.ACTION_DOWN, 0)
    for (step in 1..moves + rests) send(MotionEvent.ACTION_MOVE, step)
    send(MotionEvent.ACTION_UP, moves + rests)
    idle((moves + rests) * frame)
  }

  @Test fun onDragVerticalDragClearsFocusAndAgainOnNextTouch() {
    mount(KeyboardDismissMode.ON_DRAG)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertFalse("ON_DRAG: expected the drag to clear input focus, focus=${activity.currentFocus}", edit.isFocused)
    focusInput()
    dragBy(0f, drag / 2)
    assertFalse("ON_DRAG: expected a second touch's drag to clear focus again", edit.isFocused)
  }

  @Test fun onDragSidewaysDragClearsFocus() {
    mount(KeyboardDismissMode.ON_DRAG, contentWidth = 900.0, contentHeight = viewport)
    dragBy(-drag, 0f)
    assertTrue("Expected the sideways drag to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertFalse("ON_DRAG: expected a sideways drag to clear input focus", edit.isFocused)
  }

  @Test fun noneDragKeepsFocus() {
    mount(KeyboardDismissMode.NONE)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertTrue("NONE: expected focus to stay, focus=${activity.currentFocus}", edit.isFocused)
  }

  @Test fun interactiveDragKeepsFocus() {
    mount(KeyboardDismissMode.INTERACTIVE)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertTrue("INTERACTIVE: expected focus to stay on Android", edit.isFocused)
  }

  @Test fun onDragProgrammaticScrollKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    scrollView.nativeState.view.scrollTo(0, 300)
    idle(100)
    assertTrue("Expected the programmatic scroll to report an offset", offsets.isNotEmpty())
    assertTrue("ON_DRAG: expected a programmatic scroll to keep focus", edit.isFocused)
  }

  @Test fun onDragTapKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    dragBy(0f, 0f)
    assertTrue("Expected a tap not to scroll, offsets=$offsets", offsets.isEmpty())
    assertTrue("ON_DRAG: expected a tap to keep focus", edit.isFocused)
  }

  @Test fun switchingOnDragBackToNoneKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    scrollView.keyboardDismissMode = KeyboardDismissMode.NONE
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertTrue("Reset to NONE: expected focus to stay", edit.isFocused)
  }
}
