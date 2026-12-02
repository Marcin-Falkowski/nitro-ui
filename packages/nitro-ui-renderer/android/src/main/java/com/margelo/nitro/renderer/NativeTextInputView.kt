package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Rect
import android.text.Editable
import android.text.InputType
import android.text.Layout
import android.text.Selection
import android.text.SpannableStringBuilder
import android.text.TextWatcher
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.inputmethod.BaseInputConnection
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import android.widget.EditText
import android.widget.TextView

/** A user edit: the text before it, and the UTF-16 range replaced by [inserted]. */
internal class ProposedEdit(
  val text: String,
  val start: Int,
  val end: Int,
  val inserted: String,
  /** The selection before the edit, or null after composition. */
  val selection: IntArray?,
  val inputType: EditInputType = inferredInputType(inserted),
) {
  val proposed: String = text.replaceRange(start, end, inserted)

  /** This edit with the insertion cut so the result has at most [maxLength] UTF-16 units, never splitting a surrogate pair. */
  fun limited(maxLength: Int?): ProposedEdit {
    if (maxLength == null || proposed.length <= maxLength) return this
    var room = maxOf(0, maxLength - (text.length - (end - start))).coerceAtMost(inserted.length)
    if (room > 0 && inserted[room - 1].isHighSurrogate()) room--
    return ProposedEdit(text, start, end, inserted.substring(0, room), selection, inputType)
  }
}

/** The input type of an edit no key, menu or IME call announced: typing, a newline, or a backspace. */
internal fun inferredInputType(inserted: String): EditInputType = when {
  inserted.isEmpty() -> EditInputType.DELETECONTENTBACKWARD
  inserted == "\n" -> EditInputType.INSERTLINEBREAK
  else -> EditInputType.INSERTTEXT
}

/** The smallest UTF-16 range of [old] that [new] replaces, never splitting a surrogate pair. */
internal class TextDifference(val start: Int, val end: Int, val inserted: String)

internal fun textDifference(old: String, new: String): TextDifference {
  val shorter = minOf(old.length, new.length)
  var prefix = 0
  while (prefix < shorter && old[prefix] == new[prefix]) prefix++
  if (prefix > 0 && old[prefix - 1].isHighSurrogate()) prefix--
  var suffix = 0
  while (suffix < shorter - prefix && old[old.length - 1 - suffix] == new[new.length - 1 - suffix]) suffix++
  if (suffix > 0 && old[old.length - suffix].isLowSurrogate()) suffix--
  return TextDifference(prefix, old.length - suffix, new.substring(prefix, new.length - suffix))
}

/** The text to keep, and the selection to apply after it, or null to let the caret follow the edit. */
internal class EditDecision(val text: String, val selection: IntArray?)

internal class NativeTextInputView(context: Context) : EditText(context) {
  var decideEdit: ((ProposedEdit) -> EditDecision)? = null
  var onNativeChange: (() -> Unit)? = null
  var onFocusChange: ((Boolean) -> Unit)? = null
  /** Called instead of inserting a newline when the enter key submits. */
  var onEnterSubmit: (() -> Unit)? = null
  var readOnly = false
  /** The most UTF-16 units user edits may produce, or null for no limit. */
  var maxLength: Int? = null
  /** The error accessibility services report, or null while the content is valid. Reserved for the accessibility API. */
  var accessibilityError: CharSequence? = null
  /** Whether the enter key submits instead of inserting a newline in a multiline input. */
  var multilineSubmits = false
  var applyingText = false
  private var mutationDepth = 0
  private var compositionStart: String? = null
  private var pendingSelection: IntArray? = null
  /** What caused the edit about to be decided, set while a delete key, paste, cut or IME call runs. */
  private var pendingInputType: EditInputType? = null
  private val defaultGravity = gravity and Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK
  private val defaultAlignment = textAlignment

  var paragraphAlignment: TextAlignment? = null
    set(value) {
      field = value
      // TextView resolves textAlignment to GRAVITY in apps without Android RTL support.
      textAlignment = if (value == null) defaultAlignment else View.TEXT_ALIGNMENT_GRAVITY
      justificationMode = if (value == TextAlignment.JUSTIFY) Layout.JUSTIFICATION_MODE_INTER_WORD else Layout.JUSTIFICATION_MODE_NONE
      updateHorizontalGravity(layoutDirection)
    }

  override fun onRtlPropertiesChanged(layoutDirection: Int) {
    super.onRtlPropertiesChanged(layoutDirection)
    if (paragraphAlignment != null) updateHorizontalGravity(layoutDirection)
  }

  private fun updateHorizontalGravity(direction: Int) {
    val rtl = direction == View.LAYOUT_DIRECTION_RTL
    val horizontal = when (paragraphAlignment) {
      TextAlignment.START -> if (rtl) Gravity.RIGHT else Gravity.LEFT
      TextAlignment.CENTER -> Gravity.CENTER_HORIZONTAL
      TextAlignment.END -> if (rtl) Gravity.LEFT else Gravity.RIGHT
      TextAlignment.JUSTIFY -> if (rtl) Gravity.RIGHT else Gravity.LEFT
      null -> defaultGravity
    }
    val aligned = (gravity and Gravity.RELATIVE_HORIZONTAL_GRAVITY_MASK.inv()) or horizontal
    if (gravity != aligned) gravity = aligned
  }

  init {
    val factory =
      object : Editable.Factory() {
        override fun newEditable(source: CharSequence): Editable =
          DecisionEditable(source, this@NativeTextInputView)
      }
    setEditableFactory(factory)
    addTextChangedListener(
      object : TextWatcher {
        override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}

        override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}

        override fun afterTextChanged(s: Editable?) = changed()
      }
    )
  }

  val markedRange: TextRange?
    get() {
      val editable = text ?: return null
      val start = BaseInputConnection.getComposingSpanStart(editable)
      val end = BaseInputConnection.getComposingSpanEnd(editable)
      if (start < 0 || end < 0) return null
      val first = minOf(start, end).toDouble()
      val last = maxOf(start, end).toDouble()
      return TextRange(first, last)
    }

  override fun setText(text: CharSequence?, type: TextView.BufferType?) {
    val current = getText()?.toString() ?: ""
    val proposed = text?.toString() ?: ""
    val accepted = withInputType(EditInputType.INSERTREPLACEMENTTEXT) {
      acceptedText(current, 0, current.length, proposed)?.text ?: proposed
    }
    super.setText(accepted, type)
  }

  private var enterKeyDown = false

  override fun onSelectionChanged(selStart: Int, selEnd: Int) {
    super.onSelectionChanged(selStart, selEnd)
    changed()
  }

  override fun onFocusChanged(focused: Boolean, direction: Int, previouslyFocusedRect: Rect?) {
    super.onFocusChanged(focused, direction, previouslyFocusedRect)
    enterKeyDown = false
    onFocusChange?.invoke(focused)
  }

  private fun changed() {
    if (applyingText || mutationDepth > 0) return
    val original = compositionStart
    if (markedRange == null && original != null) {
      compositionStart = null
      confirmComposition(original, text.toString())
    }
    onNativeChange?.invoke()
  }

  /** Evaluates confirmed composition as one edit over the range that differs. */
  private fun confirmComposition(original: String, proposed: String) {
    val decide = decideEdit ?: return
    if (original == proposed) return
    val change = textDifference(original, proposed)
    val edit = ProposedEdit(original, change.start, change.end, change.inserted, null, EditInputType.INSERTCOMPOSITIONTEXT)
    val decision = if (readOnly) EditDecision(original, null) else decide(edit.limited(maxLength))
    if (decision.text == proposed && decision.selection == null) return
    val selection = decision.selection ?: followingCaret(edit, decision.text)
    replaceText(decision.text, selection[0], selection[1])
  }

  /**
   * Runs [action] with the input type its edit reports. The outermost call wins, so an IME
   * delete that arrives as a key event still reports the IME's direction.
   */
  internal inline fun <T> withInputType(inputType: EditInputType?, action: () -> T): T {
    if (inputType == null || pendingInputType != null) return action()
    pendingInputType = inputType
    try {
      return action()
    } finally {
      pendingInputType = null
    }
  }

  internal fun beginMutation(composing: Boolean = false) {
    if (composing && compositionStart == null) compositionStart = text.toString()
    mutationDepth++
  }

  internal fun endMutation() {
    mutationDepth--
    if (mutationDepth == 0) applyPendingSelection()
    changed()
  }

  /** Records the selection a decision asked for, applied once the outermost mutation ends. */
  internal fun deferSelection(selection: IntArray) {
    pendingSelection = selection
    if (mutationDepth == 0) applyPendingSelection()
  }

  // Callers such as BaseInputConnection.commitText move the caret after the replace returns,
  // so the decided selection is applied when the outermost mutation ends.
  private fun applyPendingSelection() {
    val selection = pendingSelection ?: return
    pendingSelection = null
    val length = text?.length ?: 0
    val start = selection[0].coerceIn(0, length)
    val end = selection[1].coerceIn(0, length)
    if (selectionStart != start || selectionEnd != end) setSelection(start, end)
  }

  /**
   * Decides a user edit. Returns null to leave the edit alone, or the text to keep.
   * Composition and programmatic text pass through.
   */
  internal fun acceptedText(current: String, start: Int, end: Int, inserted: CharSequence): EditDecision? {
    if (applyingText || compositionStart != null || markedRange != null) return null
    if (readOnly) return EditDecision(current, null)
    if (multilineSubmits && inserted.length == 1 && inserted[0] == '\n') {
      post { onEnterSubmit?.invoke() }
      return EditDecision(current, null)
    }
    val decide = decideEdit ?: return null
    val selection = if (selectionStart >= 0 && selectionEnd >= 0) intArrayOf(minOf(selectionStart, selectionEnd), maxOf(selectionStart, selectionEnd)) else null
    val inputType = pendingInputType ?: inferredInputType(inserted.toString())
    return decide(ProposedEdit(current, start, end, inserted.toString(), selection, inputType).limited(maxLength))
  }

  /**
   * The one path for text changed by code: setText, transformed edits and confirmed composition.
   * Replaces only the range that differs, so accessibility services receive the change as an edit
   * instead of a whole new text.
   */
  fun replaceText(value: String, start: Int? = null, end: Int? = null) {
    val previousStart = selectionStart
    val previousEnd = selectionEnd
    applyingText = true
    try {
      val editable = text
      if (editable == null) {
        setText(value)
      } else {
        val change = textDifference(editable.toString(), value)
        editable.replace(change.start, change.end, change.inserted)
      }
      val first = start ?: previousStart
      val last = end ?: previousEnd
      if (first >= 0 && last >= 0) {
        setSelection(first.coerceIn(0, value.length), last.coerceIn(0, value.length))
      }
    } finally {
      applyingText = false
    }
  }

  /** Wraps key handling so a decided selection survives the key listener's own caret update. */
  override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
    if (isEnter(keyCode)) enterKeyDown = true
    beginMutation()
    try {
      return withInputType(keyInputType(keyCode)) { super.onKeyDown(keyCode, event) }
    } finally {
      endMutation()
    }
  }

  /**
   * Swallows an enter release whose press went to another view.
   * Without this, a submit handler that focuses this input receives the release
   * and TextView advances focus past it.
   */
  override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
    if (isEnter(keyCode)) {
      if (enterKeyDown == false) return true
      enterKeyDown = false
    }
    return super.onKeyUp(keyCode, event)
  }

  private fun keyInputType(keyCode: Int): EditInputType? = when (keyCode) {
    KeyEvent.KEYCODE_DEL -> EditInputType.DELETECONTENTBACKWARD
    KeyEvent.KEYCODE_FORWARD_DEL -> EditInputType.DELETECONTENTFORWARD
    else -> null
  }

  private fun isEnter(keyCode: Int) = keyCode == KeyEvent.KEYCODE_ENTER || keyCode == KeyEvent.KEYCODE_NUMPAD_ENTER

  override fun onKeyMultiple(keyCode: Int, repeatCount: Int, event: KeyEvent?): Boolean {
    beginMutation()
    try {
      return withInputType(keyInputType(keyCode)) { super.onKeyMultiple(keyCode, repeatCount, event) }
    } finally {
      endMutation()
    }
  }

  override fun onTextContextMenuItem(id: Int): Boolean {
    beginMutation()
    try {
      val inputType = when (id) {
        android.R.id.paste, android.R.id.pasteAsPlainText -> EditInputType.INSERTFROMPASTE
        android.R.id.cut -> EditInputType.DELETEBYCUT
        android.R.id.replaceText -> EditInputType.INSERTREPLACEMENTTEXT
        else -> null
      }
      return withInputType(inputType) { super.onTextContextMenuItem(id) }
    } finally {
      endMutation()
    }
  }

  /** Describes this input to accessibility services. A View-level accessibility API extends this. */
  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    maxLength?.let { info.maxTextLength = it }
    if (readOnly) {
      info.isEditable = false
      info.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_TEXT)
      info.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_PASTE)
      info.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CUT)
    }
    val error = accessibilityError
    if (error != null) {
      info.isContentInvalid = true
      info.error = error
    }
  }

  override fun onCreateInputConnection(outAttrs: EditorInfo): InputConnection? {
    val connection = super.onCreateInputConnection(outAttrs) ?: return null
    if (readOnly) {
      outAttrs.inputType = InputType.TYPE_NULL
    } else if (multilineSubmits) {
      // The keyboard shows its action key instead of a newline key.
      outAttrs.inputType = outAttrs.inputType and InputType.TYPE_TEXT_FLAG_MULTI_LINE.inv()
      outAttrs.imeOptions = outAttrs.imeOptions and EditorInfo.IME_FLAG_NO_ENTER_ACTION.inv()
    }
    return TextInputConnection(connection, this)
  }
}

/** The caret after a transformed edit: the end of the edit, shifted by the length the decision added or removed. */
internal fun followingCaret(edit: ProposedEdit, accepted: String): IntArray {
  val editEnd = edit.start + edit.inserted.length
  val caret = (editEnd + accepted.length - edit.proposed.length).coerceIn(0, accepted.length)
  return intArrayOf(caret, caret)
}

private class DecisionEditable(source: CharSequence, private val editor: NativeTextInputView) :
  SpannableStringBuilder(source) {
  override fun replace(
    start: Int,
    end: Int,
    source: CharSequence,
    sourceStart: Int,
    sourceEnd: Int,
  ): SpannableStringBuilder {
    val current = toString()
    val replacement = source.subSequence(sourceStart, sourceEnd)
    val decision = editor.acceptedText(current, start, end, replacement)
      ?: return super.replace(start, end, source, sourceStart, sourceEnd)
    val proposed = current.replaceRange(start, end, replacement)
    val accepted = decision.text
    if (accepted == current && accepted != proposed && decision.selection == null) return this
    editor.beginMutation()
    try {
      if (accepted == proposed) {
        super.replace(start, end, source, sourceStart, sourceEnd)
        decision.selection?.let(editor::deferSelection)
        return this
      }
      // Only the range that differs is replaced, so accessibility services hear an edit, not a new text.
      val change = textDifference(current, accepted)
      super.replace(change.start, change.end, change.inserted, 0, change.inserted.length)
      val edit = ProposedEdit(current, start, end, replacement.toString(), null)
      val selection = decision.selection ?: followingCaret(edit, accepted)
      Selection.setSelection(this, selection[0].coerceIn(0, length), selection[1].coerceIn(0, length))
      editor.deferSelection(selection)
      return this
    } finally {
      editor.endMutation()
    }
  }
}
