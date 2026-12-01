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
) {
  val proposed: String = text.replaceRange(start, end, inserted)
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
  /** Whether the enter key submits instead of inserting a newline in a multiline input. */
  var multilineSubmits = false
  var applyingText = false
  private var mutationDepth = 0
  private var compositionStart: String? = null
  private var pendingSelection: IntArray? = null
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
    val accepted = acceptedText(current, 0, current.length, proposed)?.text ?: proposed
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
    var prefix = 0
    val shorter = minOf(original.length, proposed.length)
    while (prefix < shorter && original[prefix] == proposed[prefix]) prefix++
    var suffix = 0
    while (
      suffix < shorter - prefix &&
        original[original.length - 1 - suffix] == proposed[proposed.length - 1 - suffix]
    ) suffix++
    val edit = ProposedEdit(original, prefix, original.length - suffix, proposed.substring(prefix, proposed.length - suffix), null)
    val decision = if (readOnly) EditDecision(original, null) else decide(edit)
    if (decision.text == proposed && decision.selection == null) return
    val selection = decision.selection ?: followingCaret(edit, decision.text)
    replaceText(decision.text, selection[0], selection[1])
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
    return decide(ProposedEdit(current, start, end, inserted.toString(), selection))
  }

  fun replaceText(value: String, start: Int? = null, end: Int? = null) {
    val previousStart = selectionStart
    val previousEnd = selectionEnd
    applyingText = true
    try {
      setText(value)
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
      return super.onKeyDown(keyCode, event)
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

  private fun isEnter(keyCode: Int) = keyCode == KeyEvent.KEYCODE_ENTER || keyCode == KeyEvent.KEYCODE_NUMPAD_ENTER

  override fun onKeyMultiple(keyCode: Int, repeatCount: Int, event: KeyEvent?): Boolean {
    beginMutation()
    try {
      return super.onKeyMultiple(keyCode, repeatCount, event)
    } finally {
      endMutation()
    }
  }

  override fun onTextContextMenuItem(id: Int): Boolean {
    beginMutation()
    try {
      return super.onTextContextMenuItem(id)
    } finally {
      endMutation()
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
      super.replace(0, length, accepted, 0, accepted.length)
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
