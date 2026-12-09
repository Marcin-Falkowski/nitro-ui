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
import org.junit.Assert.assertEquals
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
  // Each call into KeyboardDismissal.dismiss ends in a native Promise, which Robolectric cannot load.
  // We count those failures as dismissals, but only when the stack shows they came from dismissKeyboardForDrag.
  private var dismissals = 0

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

  private fun guarded(block: () -> Unit) {
    try {
      block()
    } catch (e: UnsatisfiedLinkError) {
      val fromDrag = e.stackTrace.any { it.methodName.contains("dismissKeyboardForDrag") }
      if (!fromDrag) throw e
      dismissals++
    }
  }

  private fun mount(mode: KeyboardDismissMode, contentWidth: Double = viewport, contentHeight: Double = 900.0, clickableChild: Boolean = false) {
    val decoy = View(activity)
    decoy.isFocusable = true
    root.addView(decoy, FrameLayout.LayoutParams(10, 10))
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, contentWidth, contentHeight))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    if (clickableChild) {
      val button = View(activity)
      button.isClickable = true
      button.setOnClickListener { }
      val px = (contentHeight * scrollView.nativeState.density).toInt()
      (content.nativeState.view as android.view.ViewGroup).addView(button, FrameLayout.LayoutParams(px, px))
    }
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
      guarded { view.dispatchTouchEvent(event) }
      event.recycle()
    }
    send(MotionEvent.ACTION_DOWN, 0)
    for (step in 1..moves + rests) send(MotionEvent.ACTION_MOVE, step)
    send(MotionEvent.ACTION_UP, moves + rests)
    guarded { idle((moves + rests) * frame) }
  }

  @Test fun onDragVerticalDragClearsFocusOncePerTouch() {
    mount(KeyboardDismissMode.ON_DRAG)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertEquals("ON_DRAG: dismissals after first touch", 1, dismissals)
    assertFalse("ON_DRAG: expected the drag to clear input focus, focus=${activity.currentFocus}", edit.isFocused)
    focusInput()
    dragBy(0f, drag / 2)
    assertEquals("ON_DRAG: dismissals after second touch", 2, dismissals)
    assertFalse("ON_DRAG: expected a second touch's drag to clear focus again", edit.isFocused)
  }

  @Test fun onDragSidewaysDragClearsFocus() {
    mount(KeyboardDismissMode.ON_DRAG, contentWidth = 900.0, contentHeight = viewport)
    dragBy(-drag, 0f)
    assertTrue("Expected the sideways drag to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertEquals("ON_DRAG sideways: dismissals", 1, dismissals)
    assertFalse("ON_DRAG: expected a sideways drag to clear input focus", edit.isFocused)
  }

  @Test fun onDragDragStartingOnClickableChildClearsFocus() {
    mount(KeyboardDismissMode.ON_DRAG, clickableChild = true)
    dragBy(0f, -drag)
    assertTrue("Expected the drag over a clickable child to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertEquals("ON_DRAG clickable child: dismissals", 1, dismissals)
    assertFalse("ON_DRAG: expected focus cleared when drag starts on a clickable child", edit.isFocused)
  }

  @Test fun noneDragKeepsFocus() {
    mount(KeyboardDismissMode.NONE)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertEquals("NONE: dismissals", 0, dismissals)
    assertTrue("NONE: expected focus to stay, focus=${activity.currentFocus}", edit.isFocused)
  }

  @Test fun interactiveDragKeepsFocus() {
    mount(KeyboardDismissMode.INTERACTIVE)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertEquals("INTERACTIVE: dismissals", 0, dismissals)
    assertTrue("INTERACTIVE: expected focus to stay on Android", edit.isFocused)
  }

  @Test fun onDragProgrammaticScrollKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    guarded { scrollView.nativeState.view.scrollTo(0, 300) }
    guarded { idle(100) }
    assertTrue("Expected the programmatic scroll to report an offset", offsets.isNotEmpty())
    assertEquals("ON_DRAG programmatic: dismissals", 0, dismissals)
    assertTrue("ON_DRAG: expected a programmatic scroll to keep focus", edit.isFocused)
  }

  @Test fun onDragTapKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    dragBy(0f, 0f)
    assertTrue("Expected a tap not to scroll, offsets=$offsets", offsets.isEmpty())
    assertEquals("ON_DRAG tap: dismissals", 0, dismissals)
    assertTrue("ON_DRAG: expected a tap to keep focus", edit.isFocused)
  }

  @Test fun switchingOnDragBackToNoneKeepsFocus() {
    mount(KeyboardDismissMode.ON_DRAG)
    scrollView.keyboardDismissMode = KeyboardDismissMode.NONE
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertEquals("Reset to NONE: dismissals", 0, dismissals)
    assertTrue("Reset to NONE: expected focus to stay", edit.isFocused)
  }
}
