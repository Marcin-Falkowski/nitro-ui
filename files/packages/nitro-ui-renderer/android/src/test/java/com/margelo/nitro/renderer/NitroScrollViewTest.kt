package com.margelo.nitro.renderer

import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class NitroScrollViewTest {
  @Test
  fun addView_wrapsContentInHorizontalScrollerAndRemovesFromIt() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    val scrollView = NitroScrollView(context)
    val content = TextView(context)

    scrollView.addView(content, ViewGroup.LayoutParams(300, 200))

    assertEquals(1, scrollView.childCount)
    val horizontal = scrollView.getChildAt(0)
    assertTrue(horizontal is HorizontalScrollView)
    horizontal as HorizontalScrollView
    assertEquals(1, horizontal.childCount)
    assertSame(content, horizontal.getChildAt(0))

    scrollView.removeView(content)
    assertEquals(0, horizontal.childCount)
    assertEquals(1, scrollView.childCount)
  }

  @Test
  fun delegatesHorizontalMetricsToInnerScrollerAfterLayoutAndScroll() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    val scrollView = NitroScrollView(context)
    val content = FrameLayout(context)
    content.layoutParams = ViewGroup.LayoutParams(600, 200)
    scrollView.addView(content)

    val widthSpec = ViewGroup.LayoutParams.MATCH_PARENT
    scrollView.measure(
      android.view.View.MeasureSpec.makeMeasureSpec(300, android.view.View.MeasureSpec.EXACTLY),
      android.view.View.MeasureSpec.makeMeasureSpec(200, android.view.View.MeasureSpec.EXACTLY),
    )
    scrollView.layout(0, 0, 300, 200)

    assertTrue(scrollView.computeHorizontalScrollRange() >= 600)
    assertEquals(300, scrollView.computeHorizontalScrollExtent())
    assertEquals(0, scrollView.computeHorizontalScrollOffset())

    val horizontal = scrollView.getChildAt(0) as HorizontalScrollView
    horizontal.scrollTo(120, 0)

    assertEquals(120, scrollView.computeHorizontalScrollOffset())
    assertTrue(horizontal.canScrollHorizontally(1))
    assertFalse(horizontal.canScrollHorizontally(-1))
  }
}
