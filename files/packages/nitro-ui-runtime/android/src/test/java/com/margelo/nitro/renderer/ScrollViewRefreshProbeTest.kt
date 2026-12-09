package com.margelo.nitro.renderer

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ScrollView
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
  private lateinit var scrollView: HybridScrollView
  private var refreshes = 0
  private val onRefresh: Callback<() -> Unit> = Callback.native { -> refreshes += 1 }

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

  private val shell: SwipeRefreshLayout
    get() = scrollView.nativeState.view as SwipeRefreshLayout

  private fun mount(contentHeight: Double = 900.0) {
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, viewport, contentHeight))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
  }

  private fun stock(): Pair<SwipeRefreshLayout, IntArray> {
    val density = activity.resources.displayMetrics.density
    val px = (viewport * density).toInt()
    val srl = SwipeRefreshLayout(activity)
    val scroller = ScrollView(activity)
    val content = FrameLayout(activity)
    scroller.addView(content, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (900 * density).toInt()))
    srl.addView(scroller, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
    val calls = IntArray(1)
    srl.setOnRefreshListener { calls[0] += 1 }
    root.addView(srl, FrameLayout.LayoutParams(px, px))
    srl.measure(View.MeasureSpec.makeMeasureSpec(px, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(px, View.MeasureSpec.EXACTLY))
    srl.layout(0, 0, px, px)
    return srl to calls
  }

  private fun idle(millis: Long) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(millis))

  /** View.draw(canvas) passes AttachInfo.mDrawingTime to children; ViewRootImpl normally updates it per frame. */
  private fun syncDrawingTime(view: View) {
    val field = View::class.java.getDeclaredField("mAttachInfo")
    field.isAccessible = true
    val info = field.get(view) ?: return
    val time = info.javaClass.getDeclaredField("mDrawingTime")
    time.isAccessible = true
    time.setLong(info, SystemClock.uptimeMillis())
  }

  private fun pump(view: View, millis: Long) {
    val bitmap = Bitmap.createBitmap(maxOf(view.width, 1), maxOf(view.height, 1), Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    var elapsed = 0L
    while (elapsed < millis) {
      idle(16)
      syncDrawingTime(view)
      view.draw(canvas)
      elapsed += 16
    }
  }

  /** Ends the refresh indicator's current view animation the way ViewGroup does after its last frame. */
  private fun finishIndicatorAnimation(srl: SwipeRefreshLayout) {
    val circle = (0 until srl.childCount).map(srl::getChildAt).first { it.javaClass.simpleName == "CircleImageView" }
    val end = View::class.java.getDeclaredMethod("onAnimationEnd")
    end.isAccessible = true
    end.invoke(circle)
    idle(16)
  }

  private fun dragBy(view: View, density: Float, y: Float) {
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
  }

  @Test fun controlStockDrawnFrames() {
    val (srl, calls) = stock()
    dragBy(srl, activity.resources.displayMetrics.density, 250f)
    pump(srl, 2000)
    println("REFRESH_PROBE control-drawn: refreshing=${srl.isRefreshing} calls=${calls[0]}")
    assertEquals("control-drawn: onRefresh calls", 1, calls[0])
  }

  @Test fun controlStockAnimationEnded() {
    val (srl, calls) = stock()
    dragBy(srl, activity.resources.displayMetrics.density, 250f)
    finishIndicatorAnimation(srl)
    println("REFRESH_PROBE control-ended: refreshing=${srl.isRefreshing} calls=${calls[0]}")
    assertEquals("control-ended: onRefresh calls", 1, calls[0])
  }

  @Test fun shellDrawnFrames() {
    mount()
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    dragBy(shell, scrollView.nativeState.density.toFloat(), 250f)
    pump(shell, 2000)
    println("REFRESH_PROBE shell-drawn: refreshing=${shell.isRefreshing} calls=$refreshes")
    assertTrue("shell-drawn: expected refreshing after a long pull", shell.isRefreshing)
    assertEquals("shell-drawn: onRefresh calls after one pull", 1, refreshes)
    scrollView.setRefreshControl(onRefresh, true, 0.0, null)
    pump(shell, 500)
    assertEquals("shell-drawn: onRefresh calls after JS confirms refreshing=true", 1, refreshes)
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    pump(shell, 1000)
    assertFalse("shell-drawn: refreshing=false should stop the indicator", shell.isRefreshing)
    assertEquals("shell-drawn: onRefresh calls after refreshing=false", 1, refreshes)
  }

  @Test fun shellAnimationEnded() {
    mount()
    scrollView.setRefreshControl(onRefresh, false, 0.0, null)
    dragBy(shell, scrollView.nativeState.density.toFloat(), 250f)
    finishIndicatorAnimation(shell)
    println("REFRESH_PROBE shell-ended: refreshing=${shell.isRefreshing} calls=$refreshes")
    assertTrue("shell-ended: expected refreshing after a long pull", shell.isRefreshing)
    assertEquals("shell-ended: onRefresh calls after one pull", 1, refreshes)
  }

  @Test fun clearingDuringRefreshHidesAndDisablesPull() {
    mount()
    scrollView.setRefreshControl(onRefresh, true, 0.0, null)
    pump(shell, 500)
    scrollView.clearRefreshControl()
    pump(shell, 1000)
    assertFalse("Expected clearRefreshControl to hide the indicator", shell.isRefreshing)
    dragBy(shell, scrollView.nativeState.density.toFloat(), 250f)
    pump(shell, 2000)
    println("REFRESH_PROBE cleared: refreshing=${shell.isRefreshing} calls=$refreshes")
    assertFalse("Expected no refresh after the control is cleared", shell.isRefreshing)
    assertEquals("onRefresh calls after clear", 0, refreshes)
  }
}
