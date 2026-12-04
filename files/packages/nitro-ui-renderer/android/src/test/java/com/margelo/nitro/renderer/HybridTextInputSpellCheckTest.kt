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
  fun spellCheckFalseAddsNoSuggestionsAndTrueRestoresOriginalInputType() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val editor = NativeTextInputView(context)
    val original = editor.inputType

    val viewState = ViewState(LayoutNode(), null)
    val input = HybridTextInput.create(viewState, false, context)

    val editorField = HybridTextInput::class.java.getDeclaredField("editor")
    editorField.isAccessible = true
    val createdEditor = editorField.get(input) as NativeTextInputView
    val createdOriginal = createdEditor.inputType
    assertTrue(createdOriginal and InputType.TYPE_TEXT_FLAG_AUTO_COMPLETE != 0)

    input.spellCheck = false
    assertTrue(createdEditor.inputType and InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS != 0)

    input.spellCheck = true
    assertFalse(createdEditor.inputType and InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS != 0)
    assertEquals(createdOriginal, createdEditor.inputType)

    input.spellCheck = false
    input.spellCheck = null
    assertEquals(createdOriginal, createdEditor.inputType)
  }
}
