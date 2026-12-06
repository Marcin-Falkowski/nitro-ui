package com.margelo.nitro.renderer

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.core.Callback
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HybridTextInputCompositionTest {
  @Test
  fun compositionOnlyChangeSkipsTextListenersButNotSelectionListeners() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val editor = NativeTextInputView(context)
    val input = HybridTextInput.create(false)
    val state = input.nativeState as ViewState
    state.view as NativeTextInputView

    var textEvents = 0
    var selectionEvents = 0

    input.addOnTextChangedListener(Callback.native<(TextInputChange) -> Unit> {
      textEvents += 1
      Unit
    })
    input.addOnSelectionChangedListener(Callback.native<(TextInputChange) -> Unit> {
      selectionEvents += 1
      Unit
    })

    editor.replaceText("HANNO", 5)
    assertEquals(0, textEvents)
    assertEquals(0, selectionEvents)

    val editable = editor.text
    editor.beginMutation(composing = true)
    try {
      android.view.inputmethod.BaseInputConnection.setComposingRegion(editable, 0, 5)
    } finally {
      editor.endMutation()
    }
    assertEquals(0, textEvents)
    assertEquals(1, selectionEvents)

    editor.beginMutation(composing = true)
    try {
      editable.replace(5, 5, "X")
      android.view.inputmethod.BaseInputConnection.setComposingRegion(editable, 0, 6)
    } finally {
      editor.endMutation()
    }
    assertEquals(1, textEvents)
    assertEquals(2, selectionEvents)
  }
}
