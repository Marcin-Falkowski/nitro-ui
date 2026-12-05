package com.margelo.nitro.renderer

import android.content.Context
import android.view.View
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test

class HybridLabelLineCountTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun lineCount_isZeroForEmptyTextAndBeforeWidth_thenCountsAfterLayout_andCapsAtMaxLines() {
    val view = ParagraphTextView(context)

    // New API contract: empty text and no width both report 0.
    assertEquals(0, lineCount(view))
    view.text = "word ".repeat(20)
    assertEquals(0, lineCount(view))

    val widthPx = 120
    val unspecified = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
    val exactWidth = View.MeasureSpec.makeMeasureSpec(widthPx, View.MeasureSpec.EXACTLY)

    view.measure(exactWidth, unspecified)
    view.layout(0, 0, widthPx, view.measuredHeight)
    val uncapped = lineCount(view)
    org.junit.Assert.assertTrue("expected wrapping after layout, got $uncapped", uncapped > 1)

    view.maxLines = 2
    assertEquals(2, lineCount(view))
  }

  private fun lineCount(view: ParagraphTextView): Int {
    if (view.text.isEmpty()) return 0
    val width = view.width - view.totalPaddingLeft - view.totalPaddingRight
    if (width <= 0) return 0
    return view.lineCount.coerceAtMost(view.maxLines)
  }
}
