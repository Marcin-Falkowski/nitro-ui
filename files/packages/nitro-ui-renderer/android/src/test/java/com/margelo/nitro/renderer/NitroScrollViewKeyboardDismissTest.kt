package com.margelo.nitro.renderer

import android.content.Context
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class NitroScrollViewKeyboardDismissTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun blankSpaceDownIsUnhandledByDefault() {
    val scrollView = createScrollView()

    val handled = scrollView.dispatchTouchEvent(event(MotionEvent.ACTION_DOWN, 200f, 200f))

    assertFalse(handled)
  }

  @Test
  fun blankSpaceDownIsHandledWhenKeyboardDismissOnDragEnabled() {
    val scrollView = createScrollView().apply {
      dismissKeyboardOnDrag = true
    }

    val handled = scrollView.dispatchTouchEvent(event(MotionEvent.ACTION_DOWN, 200f, 200f))

    assertTrue(handled)
  }

  @Test
  fun childTapStillClicksWithKeyboardDismissOnDragEnabled() {
    val scrollView = createScrollView().apply {
      dismissKeyboardOnDrag = true
    }
    val child = View(context).apply {
      layout(0, 0, 80, 80)
      isClickable = true
    }
    var clicks = 0
    child.setOnClickListener { clicks++ }
    content(scrollView).addView(child, FrameLayout.LayoutParams(80, 80))

    val downHandled = scrollView.dispatchTouchEvent(event(MotionEvent.ACTION_DOWN, 40f, 40f))
    val upHandled = scrollView.dispatchTouchEvent(event(MotionEvent.ACTION_UP, 40f, 40f))

    assertTrue(downHandled)
    assertTrue(upHandled)
    assertEquals(1, clicks)
  }

  private fun createScrollView(): NitroScrollView {
    val scrollView = NitroScrollView(context)
    scrollView.layout(0, 0, 300, 300)
    val content = FrameLayout(context)
    content.layout(0, 0, 100, 100)
    scrollView.addView(content, FrameLayout.LayoutParams(100, 100))
    return scrollView
  }

  private fun content(scrollView: NitroScrollView): FrameLayout {
    val horizontal = scrollView.getChildAt(0) as android.widget.HorizontalScrollView
    return horizontal.getChildAt(0) as FrameLayout
  }

  private fun event(action: Int, x: Float, y: Float): MotionEvent =
    MotionEvent.obtain(0, 0, action, x, y, 0)
}
