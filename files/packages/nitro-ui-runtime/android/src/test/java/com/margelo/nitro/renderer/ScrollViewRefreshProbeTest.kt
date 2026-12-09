package com.margelo.nitro.renderer

import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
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
class ScrollViewRefreshProbeTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private val viewport = 300.0
  private val offsets = mutableListOf<Point>()
  private lateinit var scrollView: HybridScrollView
  private var refreshes = 0
  private lateinit var onRefresh: Callback<() -> Unit>

  @Before fun attachHost() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(root)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    onRefresh = Callback.native {
      refreshes += 1
      Unit
    }
  }

  @After fun detachHost() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private val shell: SwipeRefreshLayout
    get() = scrollView.nativeState.view as SwipeRefreshLayout

  private fun mount(contentHeight: Double = 900.0) {
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, viewport, contentHeight))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    val onScroll = Callback.native { event: ScrollEvent -> offsets += event.contentOffset }
    scrollView.setOnScroll(onScroll)
  }

  private fun idle(millis: Long) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(millis))

  /** Vertical drag from the middle of the viewport, in points. Positive y pulls down. */
  private fun dragBy(y: Float) {
    val view = scrollView.nativeState.view
    val density = scrollView.nativeState.density
    val start = (viewport / 2).toFloat()
    val down = SystemClock.uptimeMillis()
    val moves = 10
    val rests = 20
    val frame = 16L
    fun send(action: Int, step: Int) {
      val progress = minOf(step, moves).toFloat() / moves
      val event = MotionEvent.obtain(down, down + step * frame, action, start * density, (start + y * progress) * density, 0)
      view.dispatchTouchEvent(event)
      event.recycle()
    }
    send(MotionEvent.ACTION_DOWN, 0)
    for (step in 1..moves + rests) send(MotionEvent.ACTION_MOVE, step)
    send(MotionEvent.ACTION_UP, moves + rests)
    idle((moves + rests) * frame)
  }

  private fun lastY(): Double {
    assertTrue("Expected a scroll event, but onScroll was not called", offsets.isNotEmpty())
    return offsets.last().y
  }

  @Test fun pullAtTheTopRefreshesOnce() {
    mount()
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    dragBy(250f)
    idle(2000)
    assertTrue("Expected the shell to be refreshing after a long pull at the top", shell.isRefreshing)
    assertEquals("onRefresh calls after one pull", 1, refreshes)
    scrollView.setRefreshControl(onRefresh, true, 0.0, null)
    idle(500)
    assertEquals("onRefresh calls after JS confirms refreshing=true", 1, refreshes)
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    idle(1000)
    assertFalse("Expected refreshing=false to stop the indicator", shell.isRefreshing)
    assertEquals("onRefresh calls after refreshing=false", 1, refreshes)
  }

  @Test fun withoutAControlAPullNeverRefreshes() {
    mount()
    dragBy(250f)
    idle(2000)
    assertFalse("Expected no refresh without a refresh control", shell.isRefreshing)
    assertEquals(0, refreshes)
  }

  @Test fun withAControlAnUpwardDragStillScrolls() {
    mount()
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    dragBy(-200f)
    val y = lastY()
    assertTrue("Expected the content to follow the drag, but it moved $y", y > 100 && y <= 200)
    assertEquals(0, refreshes)
    assertFalse(shell.isRefreshing)
  }

  @Test fun aDownwardDragAfterScrollingScrollsBackWithoutRefreshing() {
    mount()
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    dragBy(-200f)
    val scrolled = lastY()
    dragBy(100f)
    idle(1000)
    val back = lastY()
    assertTrue("Expected the content to scroll back, from $scrolled to $back", back < scrolled && back > 0)
    assertEquals("onRefresh calls", 0, refreshes)
    assertFalse(shell.isRefreshing)
  }

  @Test fun refreshingSetInCodeShowsTheIndicatorWithoutCallingOnRefresh() {
    mount()
    scrollView.setRefreshControl(onRefresh, true, 0.0, null)
    idle(1000)
    assertTrue("Expected refreshing=true to show the indicator", shell.isRefreshing)
    assertEquals("onRefresh calls for a refresh started in code", 0, refreshes)
  }

  @Test fun clearingTheControlStopsRefreshingAndDisablesThePull() {
    mount()
    scrollView.setRefreshControl(onRefresh, true, 12.0, 0xff0000ff.toDouble())
    idle(500)
    scrollView.clearRefreshControl()
    idle(500)
    assertFalse("Expected clearing to stop the indicator", shell.isRefreshing)
    dragBy(250f)
    idle(2000)
    assertFalse("Expected no refresh after clearing", shell.isRefreshing)
    assertEquals("onRefresh calls after clearing", 0, refreshes)
  }
}
