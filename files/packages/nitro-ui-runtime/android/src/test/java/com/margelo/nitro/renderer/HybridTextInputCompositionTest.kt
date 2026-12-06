package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.inputmethod.BaseInputConnection
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.core.Callback
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@LooperMode(LooperMode.Mode.PAUSED)
class HybridTextInputCompositionTest {
  @Test
  fun compositionOnlyChangeSkipsTextListenersButNotSelectionListeners() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val editor = NativeTextInputView(context)
    val state = ViewState.create(editor)
    val input = HybridTextInput.create(editor, false, state)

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
    shadowOf(Looper.getMainLooper()).idle()
    assertEquals(0, textEvents)
    assertEquals(0, selectionEvents)

    val editable = editor.text
    editor.beginMutation(composing = true)
    try {
      BaseInputConnection.setComposingRegion(editable, 0, 5)
    } finally {
      editor.endMutation()
    }
    shadowOf(Looper.getMainLooper()).idle()
    assertEquals(0, textEvents)
    assertEquals(1, selectionEvents)

    editor.beginMutation(composing = true)
    try {
      editable.replace(5, 5, "X")
      BaseInputConnection.setComposingRegion(editable, 0, 6)
    } finally {
      editor.endMutation()
    }
    shadowOf(Looper.getMainLooper()).idle()
    assertEquals(1, textEvents)
    assertEquals(2, selectionEvents)
  }
}
