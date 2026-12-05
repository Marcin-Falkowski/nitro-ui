package com.margelo.nitro.dev

import android.view.View
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import java.lang.reflect.Field
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.robolectric.RobolectricTestRunner
import org.junit.runner.RunWith

@RunWith(RobolectricTestRunner::class)
class ErrorSheetViewMessageVisibilityTest {
  private val context = ApplicationProvider.getApplicationContext<android.content.Context>()

  private val actions = object : ErrorSheetView.Actions {
    override fun toggleSize() = Unit
    override fun showPrevious() = Unit
    override fun showNext() = Unit
    override fun reload() = Unit
    override fun hideErrors() = Unit
    override fun deleteError() = Unit
    override fun copyError() = Unit
  }

  @Test
  fun hidesCardWhenSingleLineMessageAlreadyFitsInSubtitleAndThereIsNoSource() {
    val view = sheet()
    view.update(ErrorReport("Error: Boom", "JavaScript Error"), buildError = false, index = 0, count = 1)
    measureAndLayout(view)

    val card = card(view)
    assertEquals(View.GONE, card.visibility)
  }

  @Test
  fun keepsCardVisibleForMultilineMessageWithoutSource() {
    val view = sheet()
    view.update(ErrorReport("Error: first line\nsecond line", "JavaScript Error"), buildError = false, index = 0, count = 1)
    measureAndLayout(view)

    val card = card(view)
    val header = child(card, "header")
    val codeScroll = child(card, "codeScroll")
    val message = text(card, "message")

    assertEquals(View.VISIBLE, card.visibility)
    assertEquals(View.VISIBLE, header.visibility)
    assertEquals(View.GONE, codeScroll.visibility)
    assertEquals("first line\nsecond line", message.text.toString())
  }

  @Test
  fun hidesHeaderButKeepsCodeWhenSingleLineMessageFitsAndSourceExists() {
    val view = sheet()
    val report = ErrorReport("Error: Boom", "JavaScript Error")
    report.source = ErrorSource(
      fileName = "/tmp/App.tsx",
      code = "throw new Error('Boom')",
      firstLine = 10,
      line = 10,
      column = 1,
      editorLocation = null,
      tokens = emptyList(),
    )
    view.update(report, buildError = false, index = 0, count = 1)
    measureAndLayout(view)

    val card = card(view)
    val header = child(card, "header")
    val codeScroll = child(card, "codeScroll")
    val divider = child(card, "headerDivider")

    assertEquals(View.VISIBLE, card.visibility)
    assertEquals(View.GONE, header.visibility)
    assertEquals(View.VISIBLE, codeScroll.visibility)
    assertEquals(View.GONE, divider.visibility)
  }

  @Test
  fun keepsHeaderWhenSubtitleIsEllipsized() {
    val view = sheet()
    view.update(ErrorReport("Error: This is a very long message that should be wider than a narrow sheet subtitle", "JavaScript Error"), buildError = false, index = 0, count = 1)
    measureAndLayout(view, widthPx = 320)

    val subtitle = text(view, "subtitleLabel")
    val card = card(view)
    val header = child(card, "header")

    assertTrue(subtitle.layout.getEllipsisCount(0) > 0)
    assertEquals(View.VISIBLE, card.visibility)
    assertEquals(View.VISIBLE, header.visibility)
  }

  private fun sheet(): ErrorSheetView = ErrorSheetView(context, DevStyle(context), actions)

  private fun measureAndLayout(view: ErrorSheetView, widthPx: Int = 1080, heightPx: Int = 2200) {
    val width = View.MeasureSpec.makeMeasureSpec(widthPx, View.MeasureSpec.EXACTLY)
    val height = View.MeasureSpec.makeMeasureSpec(heightPx, View.MeasureSpec.AT_MOST)
    view.measure(width, height)
    view.layout(0, 0, view.measuredWidth, view.measuredHeight)
    assertFalse(view.measuredWidth == 0)
  }

  private fun card(view: ErrorSheetView): ErrorSourceCard = field(view, "card") as ErrorSourceCard

  private fun text(target: Any, name: String): TextView = field(target, name) as TextView

  private fun child(target: Any, name: String): View = field(target, name) as View

  private fun field(target: Any, name: String): Any {
    var type: Class<*>? = target.javaClass
    while (type != null) {
      try {
        val field: Field = type.getDeclaredField(name)
        field.isAccessible = true
        return field.get(target)
      } catch (_: NoSuchFieldException) {
        type = type.superclass
      }
    }
    error("Missing field $name")
  }
}
