package com.margelo.nitro.renderer

import android.content.Context
import android.text.InputType
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HybridTextInputSpellCheckTest {
  @Test
  fun spellCheckFalseAddsNoSuggestionsAndTrueOrNullRestoresOriginalInputType() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val input = HybridTextInput.create(ViewState(NativeTextInputView(context)), false, context)

    val editorField = HybridTextInput::class.java.getDeclaredField("editor")
    editorField.isAccessible = true
    val editor = editorField.get(input) as NativeTextInputView
    val original = editor.inputType

    input.spellCheck = false
    assertTrue(editor.inputType and InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS != 0)

    input.spellCheck = true
    assertFalse(editor.inputType and InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS != 0)
    assertEquals(original, editor.inputType)

    input.spellCheck = false
    input.spellCheck = null
    assertEquals(original, editor.inputType)
  }
}
