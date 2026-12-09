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
import org.junit.Assume.assumeTrue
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
  // KeyboardDismissal.dismiss ends in a native Promise that Robolectric cannot load. Count such failures as
  // dismissals only when the stack shows they came from dismissKeyboardForDrag.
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

  private fun diag(tag: String) {
    val decor = activity.window.decorView
    println("diag[$tag]: dismissals=$dismissals currentFocus=${activity.currentFocus?.javaClass?.simpleName} editFocused=${edit.isFocused} decorFindFocus=${decor.findFocus()?.javaClass?.simpleName} editRootIsDecor=${edit.rootView === decor} touchMode=${edit.isInTouchMode} offsets=${offsets.size}")
  }

  private fun mount(mode: KeyboardDismissMode, contentWidth: Double = viewport, contentHeight: Double = 900.0, clickableContent: Boolean = false) {
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, contentWidth, contentHeight))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    if (clickableContent) {
      val v: View = content.nativeState.view
      v.isClickable = true
      v.setOnClickListener { }
    }
    scrollView.setOnScroll(Callback.native { event: ScrollEvent -> offsets += event.contentOffset })
    scrollView.keyboardDismissMode = mode
    edit = EditText(activity)
    root.addView(edit, FrameLayout.LayoutParams(400, 100))
    idle()
    edit.requestFocus()
    idle()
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

  @Test fun onDragDismissesOncePerTouchAndAgainOnSecondTouch() {
    mount(KeyboardDismissMode.ON_DRAG)
    dragBy(0f, -drag)
    diag("once-first")
    assertTrue("Expected the drag to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertEquals("ON_DRAG: dismissals after first touch (30 moves)", 1, dismissals)
    val afterFirst = offsets.size
    dragBy(0f, drag / 2)
    diag("once-second")
    assertTrue("Expected the second drag to scroll", offsets.size > afterFirst)
    assertEquals("ON_DRAG: dismissals after second touch", 2, dismissals)
  }

  @Test fun onDragDragOnClickableContentDismisses() {
    mount(KeyboardDismissMode.ON_DRAG, clickableContent = true)
    dragBy(0f, -drag)
    diag("clickable")
    assertTrue("Expected the drag over clickable content to scroll, offsets=$offsets", offsets.isNotEmpty())
    assertEquals("ON_DRAG clickable content: dismissals", 1, dismissals)
  }

  @Test fun onDragSidewaysDragOnContentThatFitsDoesNotDismiss() {
    mount(KeyboardDismissMode.ON_DRAG, contentWidth = viewport, contentHeight = 900.0)
    dragBy(-drag, 0f)
    diag("fits")
    assertTrue("Expected no scroll, offsets=$offsets", offsets.isEmpty())
    assertEquals("ON_DRAG non-scrolling drag: dismissals", 0, dismissals)
  }

  @Test fun onDragClearsFocusWhenWindowReportsIt() {
    mount(KeyboardDismissMode.ON_DRAG)
    diag("focus-before")
    assumeTrue("Robolectric does not report the input as the activity's current focus", activity.currentFocus === edit)
    dragBy(0f, -drag)
    diag("focus-after")
    assertEquals(1, dismissals)
    assertFalse("ON_DRAG: expected the drag to clear input focus", edit.isFocused)
  }

  @Test fun noneDragDoesNotDismiss() {
    mount(KeyboardDismissMode.NONE)
    dragBy(0f, -drag)
    assertTrue("Expected the drag to scroll", offsets.isNotEmpty())
    assertEquals("NONE: dismissals", 0, dismissals)
    assertTrue("NONE: focus kept", edit.isFocused)
  }
}
