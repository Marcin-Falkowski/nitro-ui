package com.margelo.nitro.renderer

import android.content.Context
import android.os.SystemClock
import android.view.MotionEvent
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf

@RunWith(RobolectricTestRunner::class)
class GestureRecognizerLocationTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  private class FakeHybridView(override val nativeState: ViewState) : HybridViewSpec by nativeState.owner, NativeView

  private fun attachFrame(left: Int, top: Int, width: Int, height: Int): FakeHybridView {
    val view = FrameLayout(context)
    view.layout(left, top, left + width, top + height)
    return FakeHybridView(ViewState(view))
  }

  private fun addChild(parent: ViewGroup, left: Int, top: Int, width: Int, height: Int): FakeHybridView {
    val view = FrameLayout(context)
    parent.addView(view, ViewGroup.LayoutParams(width, height))
    view.layout(left, top, left + width, top + height)
    return FakeHybridView(ViewState(view))
  }

  private fun motionEvent(
    downTime: Long,
    eventTime: Long,
    action: Int,
    xs: FloatArray,
    ys: FloatArray,
    actionIndex: Int = 0,
  ): MotionEvent {
    val properties = Array(xs.size) { index ->
      MotionEvent.PointerProperties().apply {
        id = index
        toolType = MotionEvent.TOOL_TYPE_FINGER
      }
    }
    val coords = Array(xs.size) { index ->
      MotionEvent.PointerCoords().apply {
        x = xs[index]
        y = ys[index]
      }
    }
    val maskedAction = action or (actionIndex shl MotionEvent.ACTION_POINTER_INDEX_SHIFT)
    return MotionEvent.obtain(
      downTime,
      eventTime,
      maskedAction,
      xs.size,
      properties,
      coords,
      0,
      0,
      1f,
      1f,
      0,
      0,
      0,
      0,
    )
  }

  @Test
  fun longPressContinuesReportingChangedAfterRecognitionAndMapsIntoAncestorCoordinates() {
    val root = attachFrame(0, 0, 400, 400)
    val container = addChild(root.nativeState.view as ViewGroup, 10, 20, 200, 200)
    val host = addChild(container.nativeState.view as ViewGroup, 30, 40, 80, 60)
    ;(container.nativeState.view as ViewGroup).scrollTo(7, 11)
    host.nativeState.view.scaleX = 2f
    host.nativeState.view.scaleY = 2f

    val recognizer = HybridLongPressGestureRecognizer().apply {
      minimumPressDuration = 0.01
      allowableMovement = 0.0
    }
    val states = mutableListOf<GestureRecognizerState>()
    recognizer.onLongPress = { current, _ -> states += current.state }

    val downTime = SystemClock.uptimeMillis()
    val down = motionEvent(downTime, downTime, MotionEvent.ACTION_DOWN, floatArrayOf(5f), floatArrayOf(6f))
    recognizer.onTouch(host.nativeState, down)
    shadowOf(android.os.Looper.getMainLooper()).idleFor(20, java.util.concurrent.TimeUnit.MILLISECONDS)

    val moveTime = downTime + 30
    val move = motionEvent(downTime, moveTime, MotionEvent.ACTION_MOVE, floatArrayOf(17f), floatArrayOf(10f))
    recognizer.onTouch(host.nativeState, move)

    val inHost = recognizer.location(host)
    val inContainer = recognizer.location(container)
    assertEquals(listOf(GestureRecognizerState.BEGAN, GestureRecognizerState.CHANGED), states)
    assertEquals(8.5, inHost.x, 0.01)
    assertEquals(5.0, inHost.y, 0.01)
    assertEquals(57.0, inContainer.x, 0.01)
    assertEquals(49.0, inContainer.y, 0.01)
  }

  @Test
  fun tapLocationUsesRemainingTouchesCentroidAndClickFallsBackToCenter() {
    val root = attachFrame(0, 0, 300, 300)
    val host = addChild(root.nativeState.view as ViewGroup, 40, 50, 80, 40)
    val recognizer = HybridTapGestureRecognizer()

    val downTime = SystemClock.uptimeMillis()
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime, MotionEvent.ACTION_DOWN, floatArrayOf(0f), floatArrayOf(0f)),
    )
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime + 5, MotionEvent.ACTION_POINTER_DOWN, floatArrayOf(10f, 20f), floatArrayOf(30f, 50f), 1),
    )
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime + 10, MotionEvent.ACTION_POINTER_UP, floatArrayOf(10f, 20f), floatArrayOf(30f, 50f), 1),
    )

    val remaining = recognizer.location(host)
    assertEquals(10.0, remaining.x, 0.01)
    assertEquals(30.0, remaining.y, 0.01)

    assertTrue(recognizer.onClick(host))
    val center = recognizer.location(host)
    assertEquals(40.0, center.x, 0.01)
    assertEquals(20.0, center.y, 0.01)
  }

  @Test
  fun panLocationUsesCentroidAcrossTouches() {
    val root = attachFrame(0, 0, 300, 300)
    val host = addChild(root.nativeState.view as ViewGroup, 0, 0, 200, 200)
    val recognizer = HybridPanGestureRecognizer()

    val downTime = SystemClock.uptimeMillis()
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime, MotionEvent.ACTION_DOWN, floatArrayOf(4f), floatArrayOf(6f)),
    )
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime + 5, MotionEvent.ACTION_POINTER_DOWN, floatArrayOf(4f, 20f), floatArrayOf(6f, 14f), 1),
    )
    recognizer.onTouch(
      host.nativeState,
      motionEvent(downTime, downTime + 10, MotionEvent.ACTION_MOVE, floatArrayOf(10f, 26f), floatArrayOf(8f, 16f)),
    )

    val location = recognizer.location(host)
    assertEquals(18.0, location.x, 0.01)
    assertEquals(12.0, location.y, 0.01)
  }
}
