package com.margelo.nitro.renderer

import android.content.Context
import android.util.TypedValue
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class TextMeasurementBaselineTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun baselineTracksTheMeasuredWidth() {
    val label = TextView(context)
    label.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
    label.text = "Baseline wrap sample text that should produce different first-line metrics when width changes."

    val measure = textMeasure(label)

    val wide = unpack(measure.measure(220f, 2, Float.NaN, 0))
    val baselineWide = measure.baseline(wide.first, wide.second)
    val expectedWide = firstLineBaseline(label)

    val narrow = unpack(measure.measure(60f, 2, Float.NaN, 0))
    val baselineNarrow = measure.baseline(narrow.first, narrow.second)
    val expectedNarrow = firstLineBaseline(label)

    assertEquals(expectedWide, baselineWide, 0.001f)
    assertEquals(expectedNarrow, baselineNarrow, 0.001f)
    assertNotEquals(
      "Sanity check: expected different first-line baselines after remeasuring at a much narrower width",
      expectedWide,
      expectedNarrow
    )
  }

  private fun firstLineBaseline(label: TextView): Float {
    val layout = label.layout ?: error("TextView layout missing after measure")
    check(layout.lineCount > 0)
    return layout.getLineBaseline(0) / label.resources.displayMetrics.density
  }

  private fun unpack(value: Long): Pair<Float, Float> {
    val width = Float.fromBits((value ushr 32).toInt())
    val height = Float.fromBits(value.toInt())
    return width to height
  }
}
