package com.margelo.nitro.renderer

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.os.Build
import android.text.InputType
import android.text.method.PasswordTransformationMethod
import android.text.method.SingleLineTransformationMethod
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.ErrorSource
import com.margelo.nitro.core.GlobalErrorHandler
import com.margelo.nitro.core.callOnUI
import com.margelo.nitro.core.callSync

class HybridTextInput
private constructor(
  private val editor: NativeTextInputView,
  override val multiline: Boolean,
  override val nativeState: ViewState,
) : HybridTextInputSpec(), NativeView, ViewOperations by nativeState {
  private var beforeChange: Callback<(TextInputEdit) -> TextInputEditResult>? = null
  private var pendingText: String? = null
  private var pendingSelection: TextRange? = null
  private var previous: TextInputChange
  private val textListeners = mutableSetOf<Callback<(TextInputChange) -> Unit>>()
  private val selectionListeners = mutableSetOf<Callback<(TextInputChange) -> Unit>>()
  private val focusListeners = mutableSetOf<Callback<(Boolean) -> Unit>>()
  private val submitListeners = mutableSetOf<Callback<(TextInputChange) -> Unit>>()
  private val layoutListeners = mutableSetOf<Callback<() -> Unit>>()
  private val defaultHighlight = editor.highlightColor

  init {
    nativeState.bind(this)
    previous = snapshot()
    editor.decideEdit = ::decide
    editor.onNativeChange = ::didChange
    editor.onFocusChange = { focused ->
      // A keyboard left open by the previous input stays up unless this input dismisses it.
      if (focused && editor.showSoftInputOnFocus == false) {
        val keyboard = editor.context.getSystemService(InputMethodManager::class.java)
        keyboard.hideSoftInputFromWindow(editor.windowToken, 0)
      }
      val current = focusListeners.toList()
      for (listener in current) listener.callOnUI(focused)
    }
    editor.onEnterSubmit = { submit(blurs = submitBehavior == SubmitBehavior.BLURANDSUBMIT) }
    editor.setOnEditorActionListener { _, actionId, event ->
      // Hardware enter arrives as a key event on single-line inputs; the keyboard's action key arrives with no event.
      if (event != null && event.action != android.view.KeyEvent.ACTION_DOWN) return@setOnEditorActionListener true
      // A multiline input that inserts newlines never submits.
      if (multiline && editor.multilineSubmits == false) return@setOnEditorActionListener false
      when (submitBehavior) {
        null -> {
          submit(blurs = false)
          false
        }
        SubmitBehavior.BLURANDSUBMIT -> {
          submit(blurs = true)
          true
        }
        else -> {
          submit(blurs = false)
          true
        }
      }
    }
  }

  private fun decide(edit: ProposedEdit): EditDecision {
    val callback = beforeChange ?: return EditDecision(edit.proposed, null)
    val payload = TextInputEdit(
      edit.text,
      edit.proposed,
      TextRange(edit.start.toDouble(), edit.end.toDouble()),
      edit.inserted,
      edit.inputType,
      edit.selection?.let { TextRange(it[0].toDouble(), it[1].toDouble()) },
    )
    return try {
      val result = callback.callSync(payload)
      EditDecision(result.text, result.selection?.let(::offsets))
    } catch (error: Throwable) {
      GlobalErrorHandler.reportError(ErrorSource.UI_CALLBACK, error)
      EditDecision(edit.text, null)
    }
  }

  private fun offsets(range: TextRange): IntArray {
    require(range.start.isFinite() && range.end.isFinite() && range.start % 1 == 0.0 && range.end % 1 == 0.0) {
      "Selection offsets must be integers."
    }
    val start = range.start.toInt()
    val end = range.end.toInt()
    return intArrayOf(minOf(start, end), maxOf(start, end))
  }

  private fun submit(blurs: Boolean) {
    val change = snapshot()
    val current = submitListeners.toList()
    for (listener in current) listener.callOnUI(change)
    if (blurs) blur()
  }

  override val text: String
    get() = editor.text.toString()

  override val selectedTextRange: TextRange?
    get() {
      val start = editor.selectionStart
      val end = editor.selectionEnd
      if (start < 0 || end < 0) return null
      val first = minOf(start, end).toDouble()
      val last = maxOf(start, end).toDouble()
      return TextRange(first, last)
    }

  override val markedTextRange: TextRange?
    get() = editor.markedRange

  override var placeholder: String?
    get() = editor.hint?.toString()
    set(value) {
      val current = placeholder
      if (current == value) return
      editor.hint = value
      invalidateLayout()
    }

  override val isFocused: Boolean
    get() = editor.hasFocus()

  // Style

  override var color: Double? = null
    set(value) {
      field = value
      editor.setTextColor(if (value == null) Color.BLACK else ViewState.colorToArgb(value))
    }

  override var placeholderColor: Double? = null
    set(value) {
      field = value
      editor.setHintTextColor(if (value == null) Color.GRAY else ViewState.colorToArgb(value))
    }

  override var fontSize: Double? = null
    set(value) {
      if (value != null) require(value.isFinite() && value > 0) { "fontSize must be positive and finite." }
      field = value
      val size = (value ?: DEFAULT_FONT_SIZE).toFloat()
      val pixels = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, editor.resources.displayMetrics)
      if (editor.textSize == pixels) return
      editor.setTextSize(TypedValue.COMPLEX_UNIT_PX, pixels)
      invalidateLayout()
    }

  private var needsFontUpdate = false
  private var needsInputTypeUpdate = false

  override var fontWeight: FontWeight? = null
    set(value) {
      field = value
      needsFontUpdate = true
    }

  override var font: String? = null
    set(value) {
      field = value
      needsFontUpdate = true
    }

  override var textAlign: TextAlignment?
    get() = editor.paragraphAlignment
    set(value) {
      editor.paragraphAlignment = value
    }

  override var selectionColor: Double? = null
    set(value) {
      field = value
      applySelectionColor(value?.let(ViewState::colorToArgb))
    }

  // Keyboard and autofill

  override var inputMode: InputMode? = null
    set(value) {
      field = value
      needsInputTypeUpdate = true
    }

  override var autoCapitalize: AutoCapitalize? = null
    set(value) {
      field = value
      needsInputTypeUpdate = true
    }

  override var autoCorrect: Boolean? = null
    set(value) {
      field = value
      needsInputTypeUpdate = true
    }

  override var spellCheck: Boolean? = null
    set(value) {
      field = value
      needsInputTypeUpdate = true
    }

  override var secureTextEntry: Boolean? = null
    set(value) {
      require(value != true || multiline == false) { "secureTextEntry requires a single-line TextInput." }
      field = value
      needsInputTypeUpdate = true
    }

  override var autoComplete: AutoComplete? = null
    set(value) {
      field = value
      if (value == AutoComplete.OFF) {
        editor.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
        editor.setAutofillHints(*emptyArray<String>())
        return
      }
      editor.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_AUTO
      val hint = value?.let(::autofillHint)
      if (hint == null) editor.setAutofillHints(*emptyArray<String>()) else editor.setAutofillHints(hint)
    }

  override var enterKeyHint: EnterKeyHint? = null
    set(value) {
      field = value
      needsInputTypeUpdate = true
    }

  override var submitBehavior: SubmitBehavior? = null
    set(value) {
      field = value
      editor.multilineSubmits = multiline && value != null && value != SubmitBehavior.NEWLINE
      needsInputTypeUpdate = true
    }

  override var readOnly: Boolean? = null
    set(value) {
      field = value
      editor.readOnly = value == true
      needsInputTypeUpdate = true
    }

  override var selectTextOnFocus: Boolean? = null
    set(value) {
      field = value
      editor.setSelectAllOnFocus(value == true)
    }

  override var caretHidden: Boolean? = null
    set(value) {
      field = value
      editor.isCursorVisible = value != true
    }

  override var maxLength: Double? = null
    set(value) {
      require(value == null || (value >= 0 && value % 1 == 0.0 && value <= Int.MAX_VALUE)) {
        "maxLength must be a nonnegative integer."
      }
      field = value
      editor.maxLength = value?.toInt()
    }

  override fun afterUpdate() {
    nativeState.afterUpdate()
    if (needsFontUpdate) {
      needsFontUpdate = false
      applyFont()
      invalidateLayout()
    }
    if (needsInputTypeUpdate) {
      needsInputTypeUpdate = false
      applyInputType()
    }
  }

  private fun applyFont() {
    val asset = font
    val weight = fontWeight
    editor.typeface = when {
      asset != null -> AssetFonts.load(asset)
      weight == null || weight == FontWeight.REGULAR -> Typeface.DEFAULT
      else -> {
        check(Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
          "Non-regular system font weights require Android 9 or later."
        }
        val value = when (weight) {
          FontWeight.REGULAR -> 400
          FontWeight.MEDIUM -> 500
          FontWeight.SEMIBOLD -> 600
          FontWeight.BOLD -> 700
        }
        Typeface.create(Typeface.DEFAULT, value, false)
      }
    }
  }

  // The key listener stays the text listener installed at creation, so number keyboards
  // still accept formatted text such as group separators and currency symbols.
  private fun applyInputType() {
    val secure = secureTextEntry == true
    var type = when (inputMode) {
      InputMode.NUMERIC -> InputType.TYPE_CLASS_NUMBER
      InputMode.DECIMAL -> InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_FLAG_DECIMAL
      InputMode.TEL -> InputType.TYPE_CLASS_PHONE
      InputMode.EMAIL -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS
      InputMode.URL -> InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
      else -> InputType.TYPE_CLASS_TEXT
    }
    val textClass = type and InputType.TYPE_MASK_CLASS == InputType.TYPE_CLASS_TEXT
    if (secure) {
      type = if (textClass) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
      else if (type and InputType.TYPE_MASK_CLASS == InputType.TYPE_CLASS_NUMBER) type or InputType.TYPE_NUMBER_VARIATION_PASSWORD
      else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
    }
    if (type and InputType.TYPE_MASK_CLASS == InputType.TYPE_CLASS_TEXT) {
      if (multiline) type = type or InputType.TYPE_TEXT_FLAG_MULTI_LINE
      type = type or when (autoCapitalize) {
        AutoCapitalize.SENTENCES -> InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        AutoCapitalize.WORDS -> InputType.TYPE_TEXT_FLAG_CAP_WORDS
        AutoCapitalize.CHARACTERS -> InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS
        else -> 0
      }
      if (autoCorrect == true) type = type or InputType.TYPE_TEXT_FLAG_AUTO_CORRECT
      // Android has one switch for both: suggestions off also turns correction off.
      if (autoCorrect == false || spellCheck == false) type = type or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
    }
    if (editor.inputType != type) {
      val selectionStart = editor.selectionStart
      val selectionEnd = editor.selectionEnd
      editor.setRawInputType(type)
      editor.transformationMethod = when {
        secure -> PasswordTransformationMethod.getInstance()
        multiline -> null
        else -> SingleLineTransformationMethod.getInstance()
      }
      if (selectionStart >= 0 && selectionEnd >= 0) editor.setSelection(selectionStart, selectionEnd)
    }
    editor.imeOptions = when (enterKeyHint) {
      EnterKeyHint.ENTER -> EditorInfo.IME_ACTION_NONE
      EnterKeyHint.DONE -> EditorInfo.IME_ACTION_DONE
      EnterKeyHint.GO -> EditorInfo.IME_ACTION_GO
      EnterKeyHint.NEXT -> EditorInfo.IME_ACTION_NEXT
      EnterKeyHint.PREVIOUS -> EditorInfo.IME_ACTION_PREVIOUS
      EnterKeyHint.SEARCH -> EditorInfo.IME_ACTION_SEARCH
      EnterKeyHint.SEND -> EditorInfo.IME_ACTION_SEND
      null -> EditorInfo.IME_ACTION_UNSPECIFIED
    }
    editor.showSoftInputOnFocus = readOnly != true && inputMode != InputMode.NONE
    if (editor.hasFocus()) {
      val keyboard = editor.context.getSystemService(InputMethodManager::class.java)
      keyboard.restartInput(editor)
      if (editor.showSoftInputOnFocus == false) keyboard.hideSoftInputFromWindow(editor.windowToken, 0)
    }
  }

  private fun applySelectionColor(color: Int?) {
    // The highlight sits behind the text, so it is drawn translucent like the iOS selection.
    editor.highlightColor = if (color == null) defaultHighlight else Color.argb(Color.alpha(color) * 2 / 5, Color.red(color), Color.green(color), Color.blue(color))
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
    val tint = color?.let(ColorStateList::valueOf)
    editor.textCursorDrawable?.let { it.mutate(); it.setTintList(tint) }
    editor.textSelectHandle?.let { it.mutate(); it.setTintList(tint) }
    editor.textSelectHandleLeft?.let { it.mutate(); it.setTintList(tint) }
    editor.textSelectHandleRight?.let { it.mutate(); it.setTintList(tint) }
  }

  // Methods

  override fun setText(text: String, selection: TextRange?) {
    if (markedTextRange != null) {
      pendingText = text
      pendingSelection = selection
      return
    }
    pendingText = null
    pendingSelection = null
    val range = selection?.let(::offsets)
    if (this.text == text) {
      if (range != null) applySelection(range[0], range[1])
      return
    }
    editor.replaceText(text, range?.get(0), range?.get(1))
    previous = snapshot()
    invalidateLayout()
  }

  override fun setSelection(start: Double, end: Double) {
    if (markedTextRange != null) return
    val range = offsets(TextRange(start, end))
    applySelection(range[0], range[1])
  }

  private fun applySelection(start: Int, end: Int) {
    val length = editor.text?.length ?: 0
    editor.applyingText = true
    try {
      editor.setSelection(start.coerceIn(0, length), end.coerceIn(0, length))
    } finally {
      editor.applyingText = false
    }
    previous = snapshot()
  }

  override fun setOnBeforeTextChange(callback: Callback<(TextInputEdit) -> TextInputEditResult>?) {
    beforeChange = callback
  }

  override fun focus(): Boolean {
    if (editor.isAttachedToWindow == false) {
      // A freshly created input is not in the window yet; focus once it is.
      editor.post { focus() }
      return false
    }
    val focused = editor.requestFocus()
    if (focused && editor.showSoftInputOnFocus) {
      val keyboard = editor.context.getSystemService(InputMethodManager::class.java)
      keyboard.showSoftInput(editor, InputMethodManager.SHOW_IMPLICIT)
    }
    return focused
  }

  override fun blur(): Boolean {
    editor.clearFocus()
    val keyboard = editor.context.getSystemService(InputMethodManager::class.java)
    keyboard.hideSoftInputFromWindow(editor.windowToken, 0)
    return !editor.hasFocus()
  }

  private fun snapshot() = TextInputChange(text, selectedTextRange, markedTextRange)

  private fun didChange() {
    val change = snapshot()
    val old = previous
    if (change == old) return
    previous = change
    val markedChanged = change.markedTextRange != old.markedTextRange
    if (change.text != old.text || markedChanged) {
      val current = textListeners.toList()
      for (listener in current) listener.callOnUI(change)
    }
    if (change.selectedTextRange != old.selectedTextRange || markedChanged) {
      val current = selectionListeners.toList()
      for (listener in current) listener.callOnUI(change)
    }
    if (change.text != old.text) invalidateLayout()
    if (change.markedTextRange == null) {
      val pending = pendingText
      if (pending != null) setText(pending, pendingSelection)
    }
  }

  private fun invalidateLayout() {
    nativeState.layoutNode.markDirty()
    val current = layoutListeners.toList()
    for (listener in current) listener.callOnUI()
  }

  override fun addOnTextChangedListener(
    listener: Callback<(TextInputChange) -> Unit>
  ): ListenerSubscription = subscribe(textListeners, listener)

  override fun addOnSelectionChangedListener(
    listener: Callback<(TextInputChange) -> Unit>
  ): ListenerSubscription = subscribe(selectionListeners, listener)

  override fun addOnFocusChangedListener(
    listener: Callback<(Boolean) -> Unit>
  ): ListenerSubscription = subscribe(focusListeners, listener)

  override fun addOnSubmitEditingListener(
    listener: Callback<(TextInputChange) -> Unit>
  ): ListenerSubscription = subscribe(submitListeners, listener)

  override fun addOnLayoutInvalidatedListener(
    listener: Callback<() -> Unit>
  ): ListenerSubscription = subscribe(layoutListeners, listener)

  private fun <T : Function<*>> subscribe(
    listeners: MutableSet<Callback<T>>,
    listener: Callback<T>,
  ): ListenerSubscription {
    listeners.add(listener)
    val remove: Callback<() -> Unit> =
      Callback.native {
        listeners.remove(listener)
        Unit
      }
    return ListenerSubscription(remove)
  }

  companion object : HybridTextInputSpec.Companion {
    private const val DEFAULT_FONT_SIZE = 17.0

    fun create(multiline: Boolean): HybridTextInput {
      val editor = NativeTextInputView(AndroidHost.context)
      editor.setTextColor(Color.BLACK)
      editor.setHintTextColor(Color.GRAY)
      editor.textSize = DEFAULT_FONT_SIZE.toFloat()
      editor.includeFontPadding = false
      editor.minWidth = 0
      editor.minHeight = 0
      editor.inputType =
        if (multiline) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE
        else InputType.TYPE_CLASS_TEXT
      editor.setSingleLine(multiline == false)
      editor.gravity =
        if (multiline) Gravity.TOP or Gravity.START else Gravity.CENTER_VERTICAL or Gravity.START
      val measure = textMeasure(editor)
      val state = ViewState(editor, measure)
      return HybridTextInput(editor, multiline, state)
    }
  }
}

/** Maps an HTML autocomplete token to the androidx.autofill HintConstants value. */
private fun autofillHint(token: AutoComplete): String? =
  when (token) {
    AutoComplete.OFF -> null
    AutoComplete.NAME -> "personName"
    AutoComplete.GIVEN_NAME -> "personGivenName"
    AutoComplete.ADDITIONAL_NAME -> "personMiddleName"
    AutoComplete.FAMILY_NAME -> "personFamilyName"
    AutoComplete.USERNAME -> "username"
    AutoComplete.EMAIL -> "emailAddress"
    AutoComplete.TEL -> "phoneNumber"
    AutoComplete.CURRENT_PASSWORD -> "password"
    AutoComplete.NEW_PASSWORD -> "newPassword"
    AutoComplete.ONE_TIME_CODE -> "smsOTPCode"
    AutoComplete.STREET_ADDRESS -> "streetAddress"
    AutoComplete.ADDRESS_LEVEL1 -> "addressRegion"
    AutoComplete.ADDRESS_LEVEL2 -> "addressLocality"
    AutoComplete.POSTAL_CODE -> "postalCode"
    AutoComplete.COUNTRY_NAME -> "addressCountry"
    AutoComplete.CC_NUMBER -> "creditCardNumber"
    AutoComplete.CC_EXP -> "creditCardExpirationDate"
    AutoComplete.CC_EXP_MONTH -> "creditCardExpirationMonth"
    AutoComplete.CC_EXP_YEAR -> "creditCardExpirationYear"
    AutoComplete.CC_CSC -> "creditCardSecurityCode"
    AutoComplete.BDAY -> "birthDateFull"
    AutoComplete.BDAY_DAY -> "birthDateDay"
    AutoComplete.BDAY_MONTH -> "birthDateMonth"
    AutoComplete.BDAY_YEAR -> "birthDateYear"
  }
