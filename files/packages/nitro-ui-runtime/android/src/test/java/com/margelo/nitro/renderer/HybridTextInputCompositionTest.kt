package com.margelo.nitro.renderer

import android.content.Context
import android.text.Editable
import android.text.SpannableStringBuilder
import android.view.View
import com.margelo.nitro.core.Callback
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

@RunWith(RobolectricTestRunner::class)
class HybridTextInputCompositionTest {
  @Test
  fun compositionOnlyChangeSkipsTextListenersButNotSelectionListeners() {
    val context = RuntimeEnvironment.getApplication()
    val editor = FakeNativeTextInputView(context)
    val state = ViewState(View(context), null)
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

    editor.setSnapshot(text = "HANNO", selectionStart = 5, selectionEnd = 5, marked = null)
    editor.fireNativeChange()
    assertEquals(0, textEvents)
    assertEquals(0, selectionEvents)

    editor.setSnapshot(text = "HANNO", selectionStart = 5, selectionEnd = 5, marked = TextRange(0.0, 5.0))
    editor.fireNativeChange()
    assertEquals(0, textEvents)
    assertEquals(1, selectionEvents)

    editor.setSnapshot(text = "HANNOX", selectionStart = 6, selectionEnd = 6, marked = TextRange(0.0, 6.0))
    editor.fireNativeChange()
    assertEquals(1, textEvents)
    assertEquals(2, selectionEvents)
  }
}

private class FakeNativeTextInputView(context: Context) : View(context), NativeTextInputView {
  private var value: Editable = SpannableStringBuilder("")
  private var selStart: Int = -1
  private var selEnd: Int = -1
  override var markedRange: TextRange? = null
  override var decideEdit: ((String, String) -> String)? = null
  override var onNativeChange: (() -> Unit)? = null

  fun setSnapshot(text: String, selectionStart: Int, selectionEnd: Int, marked: TextRange?) {
    value = SpannableStringBuilder(text)
    selStart = selectionStart
    selEnd = selectionEnd
    markedRange = marked
  }

  fun fireNativeChange() {
    onNativeChange?.invoke()
  }

  override fun getText(): Editable = value

  override fun replaceText(text: String) {
    value = SpannableStringBuilder(text)
    selStart = text.length
    selEnd = text.length
  }

  override fun getSelectionStart(): Int = selStart

  override fun getSelectionEnd(): Int = selEnd
}