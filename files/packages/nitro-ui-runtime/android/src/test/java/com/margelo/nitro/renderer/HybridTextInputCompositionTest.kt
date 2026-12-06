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

    editor.beginMutation(composing = true)
    try {
      editor.replaceText("HANNO", 5)
      BaseInputConnection.setComposingRegion(editor.text, 0, 5)
    } finally {
      editor.endMutation()
    }
    shadowOf(Looper.getMainLooper()).idle()
    assertEquals("composition-only change should not notify text listeners", 0, textEvents)
    assertEquals("composition-only change should notify selection listeners", 1, selectionEvents)

    editor.beginMutation(composing = true)
    try {
      editor.text.replace(5, 5, "X")
      BaseInputConnection.setComposingRegion(editor.text, 0, 6)
    } finally {
      editor.endMutation()
    }
    shadowOf(Looper.getMainLooper()).idle()
    assertEquals("real text edit should notify text listeners once", 1, textEvents)
    assertEquals("selection listeners should also observe the text+composition change", 2, selectionEvents)
  }
}
