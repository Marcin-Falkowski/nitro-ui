package com.margelo.nitroui.example

import android.app.Application
import android.view.View
import android.view.View.MeasureSpec
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.dev.DevStyle
import com.margelo.nitro.dev.ErrorReport
import com.margelo.nitro.dev.ErrorSheetView
import com.margelo.nitro.dev.ErrorSource
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class ErrorSheetViewTest {
  private val context: Application = ApplicationProvider.getApplicationContext()
  private val style = DevStyle(context)
  private val noOpActions = object : ErrorSheetView.Actions {
    override fun toggleSize() {}
    override fun showPrevious() {}
    override fun showNext() {}
    override fun reload() {}
    override fun hideErrors() {}
    override fun deleteError() {}
    override fun copyError() {}
  }

  @Test
  fun singleLineMessageWithSource_hidesCardMessageWhenSubtitleFits() {
    val view = ErrorSheetView(context, style, noOpActions)
    view.update(report(summary = "Short message", withSource = true), buildError = false, index = 0, count = 1)

    measureAndLayout(view, widthPx = 1080)

    val card = findDescendant<LinearLayout>(view) { it.javaClass.simpleName == "ErrorSourceCard" }
    val header = card.getChildAt(0)
    val divider = card.getChildAt(1)
    val codeScroll = card.getChildAt(2)

    assertEquals(View.GONE, header.visibility)
    assertEquals(View.GONE, divider.visibility)
    assertEquals(View.VISIBLE, codeScroll.visibility)
    assertEquals(View.VISIBLE, card.visibility)
  }

  @Test
  fun multiLineMessageWithSource_keepsCardMessageAndEllipsizedSubtitle() {
    val view = ErrorSheetView(context, style, noOpActions)
    view.update(report(summary = "First line\nSecond line", withSource = true), buildError = false, index = 0, count = 1)

    measureAndLayout(view, widthPx = 1080)

    val titleColumn = findDescendant<LinearLayout>(view) {
      it.childCount == 2 && (it.getChildAt(0) as? TextView)?.text?.toString() == "TypeError"
    }
    val subtitle = titleColumn.getChildAt(1) as TextView
    val card = findDescendant<LinearLayout>(view) { it.javaClass.simpleName == "ErrorSourceCard" }
    val header = card.getChildAt(0)
    val divider = card.getChildAt(1)

    assertEquals("First line…", subtitle.text.toString())
    assertEquals(View.VISIBLE, header.visibility)
    assertEquals(View.VISIBLE, divider.visibility)
  }

  @Test
  fun sourceLessSingleLine_keepsMessageVisible() {
    val view = ErrorSheetView(context, style, noOpActions)
    view.update(report(summary = "Only message", withSource = false), buildError = false, index = 0, count = 1)

    measureAndLayout(view, widthPx = 1080)

    val card = findDescendant<LinearLayout>(view) { it.javaClass.simpleName == "ErrorSourceCard" }
    val header = card.getChildAt(0)
    val divider = card.getChildAt(1)
    val codeScroll = card.getChildAt(2)

    assertEquals(View.VISIBLE, header.visibility)
    assertEquals(View.GONE, divider.visibility)
    assertEquals(View.GONE, codeScroll.visibility)
    assertEquals(View.VISIBLE, card.visibility)
  }

  @Test
  fun longSingleLineWithSource_keepsCardMessageWhenSubtitleEllipsizes() {
    val view = ErrorSheetView(context, style, noOpActions)
    val longMessage = "This is a very long single-line message that should not fit inside the centered subtitle area of the error sheet when measured at a phone-sized width."
    view.update(report(summary = longMessage, withSource = true), buildError = false, index = 0, count = 1)

    measureAndLayout(view, widthPx = 320)

    val navBar = findDescendant<FrameLayout>(view) {
      it.childCount >= 3 && (it.getChildAt(1) as? LinearLayout)?.childCount == 2
    }
    val titleColumn = navBar.getChildAt(1) as LinearLayout
    val subtitle = titleColumn.getChildAt(1) as TextView
    val card = findDescendant<LinearLayout>(view) { it.javaClass.simpleName == "ErrorSourceCard" }
    val header = card.getChildAt(0)

    assertTrue(subtitle.layout.getEllipsisCount(0) > 0)
    assertEquals(View.VISIBLE, header.visibility)
    assertEquals(View.VISIBLE, card.visibility)
  }

  private fun report(summary: String, withSource: Boolean): ErrorReport {
    val source = if (withSource) {
      ErrorSource(
        fileName = "src/App.tsx",
        line = 2,
        firstLine = 1,
        code = "const x = 1\nthrow new Error('boom')\n",
        editorLocation = null,
        tokens = emptyList(),
      )
    } else null
    return ErrorReport(
      title = "TypeError",
      summary = summary,
      stack = "stack",
      frames = emptyList(),
      source = source,
      fatal = true,
      occurrences = 1,
    )
  }

  private fun measureAndLayout(view: View, widthPx: Int) {
    val widthSpec = MeasureSpec.makeMeasureSpec(widthPx, MeasureSpec.EXACTLY)
    val heightSpec = MeasureSpec.makeMeasureSpec(2400, MeasureSpec.AT_MOST)
    view.measure(widthSpec, heightSpec)
    view.layout(0, 0, view.measuredWidth, view.measuredHeight)
  }

  private inline fun <reified T : View> findDescendant(root: View, crossinline predicate: (T) -> Boolean): T {
    if (root is T && predicate(root)) return root
    if (root is android.view.ViewGroup) {
      for (i in 0 until root.childCount) {
        val child = root.getChildAt(i)
        try {
          return findDescendant(child, predicate)
        } catch (_: NoSuchElementException) {
        }
      }
    }
    throw NoSuchElementException("No matching ${T::class.java.simpleName} under ${root.javaClass.simpleName}")
  }
}
