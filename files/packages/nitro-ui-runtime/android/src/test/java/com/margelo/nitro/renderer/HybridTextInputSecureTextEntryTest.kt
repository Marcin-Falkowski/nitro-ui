package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Typeface
import android.text.InputType
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertSame
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.Implements

@Implements(LayoutNode::class, isInAndroidSdk = false, callThroughByDefault = false)
class ShadowLayoutNode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
class HybridTextInputSecureTextEntryTest {
  private fun context(): Context = ApplicationProvider.getApplicationContext()

  @Test
  fun replaceInputType_preservesTextSelectionTypeface_andSkipsNativeChange() {
    val view = NativeTextInputView(context())
    var changes = 0
    view.onNativeChange = { changes++ }
    view.setText("secret")
    view.setSelection(2, 5)
    val originalTypeface = Typeface.SERIF
    view.typeface = originalTypeface

    view.replaceInputType(InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)

    assertEquals("secret", view.text.toString())
    assertEquals(2, view.selectionStart)
    assertEquals(5, view.selectionEnd)
    assertSame(originalTypeface, view.typeface)
    assertEquals(0, changes)
  }

  @Test
  fun secureTextEntry_toggleKeepsTextSelection_andTextClassBits() {
    val state = ViewState(LayoutNode())
    val editor = NativeTextInputView(context())
    editor.inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_NORMAL
    editor.setText("secret")
    editor.setSelection(1, 4)
    val originalTypeface = Typeface.SERIF
    editor.typeface = originalTypeface
    var changes = 0
    editor.onNativeChange = { changes++ }
    val input = HybridTextInput.createSingleLine(editor, state)

    input.secureTextEntry = true

    assertEquals("secret", editor.text.toString())
    assertEquals(1, editor.selectionStart)
    assertEquals(4, editor.selectionEnd)
    assertSame(originalTypeface, editor.typeface)
    assertEquals(0, changes)
    assertEquals(InputType.TYPE_CLASS_TEXT, editor.inputType and InputType.TYPE_MASK_CLASS)
    assertEquals(InputType.TYPE_TEXT_VARIATION_PASSWORD, editor.inputType and InputType.TYPE_MASK_VARIATION)

    input.secureTextEntry = false

    assertEquals("secret", editor.text.toString())
    assertEquals(1, editor.selectionStart)
    assertEquals(4, editor.selectionEnd)
    assertSame(originalTypeface, editor.typeface)
    assertEquals(0, changes)
    assertEquals(InputType.TYPE_CLASS_TEXT, editor.inputType and InputType.TYPE_MASK_CLASS)
    assertEquals(InputType.TYPE_TEXT_VARIATION_NORMAL, editor.inputType and InputType.TYPE_MASK_VARIATION)
  }

  @Test
  fun multiline_secureTextEntry_isIgnored() {
    val state = ViewState(LayoutNode())
    val editor = NativeTextInputView(context())
    val original = editor.inputType
    val input = HybridTextInput.createMultiline(editor, state)

    input.secureTextEntry = true

    assertEquals(original, editor.inputType)
    assertNotNull(input.secureTextEntry)
    assertEquals(true, input.secureTextEntry)
  }
}
