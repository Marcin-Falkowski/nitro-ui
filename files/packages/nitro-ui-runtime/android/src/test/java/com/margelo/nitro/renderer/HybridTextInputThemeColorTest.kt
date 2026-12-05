package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Color
import android.widget.EditText
import androidx.appcompat.view.ContextThemeWrapper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HybridTextInputThemeColorTest {
  private fun withHostContext(themeResId: Int, block: () -> Unit) {
    val field = AndroidHost::class.java.getDeclaredField("context")
    field.isAccessible = true
    val original = field.get(null) as Context
    try {
      field.set(null, ContextThemeWrapper(original, themeResId))
      block()
    } finally {
      field.set(null, original)
    }
  }

  private fun editorFrom(input: HybridTextInput): EditText {
    val field = HybridTextInput::class.java.getDeclaredField("editor")
    field.isAccessible = true
    return field.get(input) as EditText
  }

  @Test
  fun createUsesThemeTextColorInsteadOfHardcodedBlack() {
    withHostContext(androidx.appcompat.R.style.Theme_AppCompat_DayNight) {
      val expected = EditText(AndroidHost.context).currentTextColor
      val input = HybridTextInput.create(multiline = false)
      val actual = editorFrom(input).currentTextColor
      assertEquals(expected, actual)
      assertNotEquals(Color.BLACK, actual)
    }
  }
}
