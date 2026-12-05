package com.margelo.nitro.renderer

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test

class HybridLabelLineCountTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun lineCount_isZeroForEmptyText() {
    val label = HybridLabel.create(context)
    label.text = ""
    layout(label, 120, 200)
    assertEquals(0.0, label.lineCount, 0.0)
  }

  @Test
  fun lineCount_isZeroBeforeWidthIsKnown() {
    val label = HybridLabel.create(context)
    label.text = "wrap wrap wrap wrap"
    assertEquals(0.0, label.lineCount, 0.0)
  }

  @Test
  fun lineCount_matchesWrappedLayoutAfterFrame() {
    val label = HybridLabel.create(context)
    label.text = "wrap wrap wrap wrap"
    layout(label, 60, 400)
    val native = label.nativeState.view as View
    val textView = native as android.widget.TextView
    assertEquals(textView.lineCount.toDouble(), label.lineCount, 0.0)
  }

  @Test
  fun lineCount_respectsNumberOfLinesCapInClipMode() {
    val label = HybridLabel.create(context)
    label.text = "one two three four five six seven eight nine ten"
    label.numberOfLines = 2.0
    label.ellipsizeMode = EllipsizeMode.CLIP
    layout(label, 60, 400)
    assertEquals(2.0, label.lineCount, 0.0)
  }

  private fun layout(label: HybridLabel, widthPx: Int, heightPx: Int) {
    val parent = FrameLayout(context)
    parent.addView(label.nativeState.view)
    val widthSpec = View.MeasureSpec.makeMeasureSpec(widthPx, View.MeasureSpec.EXACTLY)
    val heightSpec = View.MeasureSpec.makeMeasureSpec(heightPx, View.MeasureSpec.AT_MOST)
    parent.measure(widthSpec, heightSpec)
    parent.layout(0, 0, widthPx, parent.measuredHeight)
    label.nativeState.setFrame(Frame(0.0, 0.0, widthPx.toDouble(), parent.measuredHeight.toDouble()))
  }
}
