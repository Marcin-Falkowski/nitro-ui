internal import UIKit

final class MultilineTextInputView: UITextView, NativeTextInput, UITextViewDelegate {
  var caretHidden = false
  var isReadOnly = false
  var accessibilityError: String?
  var onBeforeTextChange: ((NSRange, String) -> Bool)?
  var pendingInputType: EditInputType?
  var onFocusChange: ((Bool) -> Void)?
  var onReturn: (() -> Void)?
  var onWindowChange: (() -> Void)?
  private let placeholderLabel = UILabel()
  private var onChange: (() -> Void)?

  var inputText: String {
    get { return text ?? "" }
    set { text = newValue }
  }

  var placeholder: String? {
    get { return placeholderLabel.text }
    set { placeholderLabel.text = newValue }
  }

  var contentInsets: UIEdgeInsets {
    get { return textContainerInset }
    set { textContainerInset = newValue }
  }

  override var textAlignment: NSTextAlignment {
    didSet { placeholderLabel.textAlignment = textAlignment }
  }

  func observeChanges(_ listener: @escaping () -> Void) {
    onChange = listener
    delegate = self
    textContainer.lineFragmentPadding = 0
    placeholderLabel.font = font
    placeholderLabel.textColor = .placeholderText
    placeholderLabel.isUserInteractionEnabled = false
    placeholderLabel.isAccessibilityElement = false
    addSubview(placeholderLabel)
    updatePlaceholder()
  }

  func updatePlaceholder() {
    placeholderLabel.isHidden = hasText
  }

  func setPlaceholder(_ text: String?, color: UIColor?) {
    placeholder = text
    placeholderLabel.textColor = color ?? .placeholderText
    setNeedsLayout()
  }

  func apply(traits: InputTraits) {
    keyboardType = traits.keyboardType
    returnKeyType = traits.returnKeyType
    autocapitalizationType = traits.autocapitalizationType
    autocorrectionType = traits.autocorrectionType
    spellCheckingType = traits.spellCheckingType
    textContentType = traits.textContentType
    isSecureTextEntry = traits.isSecureTextEntry
    let keyboardView = traits.hidesKeyboard ? UIView(frame: .zero) : nil
    // A suppressed keyboard keeps its empty input view; restoring it brings back this one.
    if KeyboardDismissal.shared.replaceSuppressedInputView(keyboardView, for: self) == false {
      inputView = keyboardView
    }
    if isFirstResponder {
      reloadInputViews()
    }
  }

  /// Appends the accessibility error, when there is one, to the value VoiceOver reads.
  override var accessibilityValue: String? {
    get {
      guard let accessibilityError else { return super.accessibilityValue }
      return [super.accessibilityValue, accessibilityError].compactMap { $0 }.filter { $0.isEmpty == false }.joined(separator: ", ")
    }
    set { super.accessibilityValue = newValue }
  }

  override func deleteBackward() {
    withInputType(.deletecontentbackward) { super.deleteBackward() }
  }

  override func paste(_ sender: Any?) {
    withInputType(.insertfrompaste) { super.paste(sender) }
  }

  override func pasteAndMatchStyle(_ sender: Any?) {
    withInputType(.insertfrompaste) { super.pasteAndMatchStyle(sender) }
  }

  override func cut(_ sender: Any?) {
    withInputType(.deletebycut) { super.cut(sender) }
  }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    guard isForwardDelete(presses) else { return super.pressesBegan(presses, with: event) }
    withInputType(.deletecontentforward) { super.pressesBegan(presses, with: event) }
  }

  override func caretRect(for position: UITextPosition) -> CGRect {
    return caretHidden ? .zero : super.caretRect(for: position)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    onWindowChange?()
  }

  override func sizeThatFits(_ size: CGSize) -> CGSize {
    let textSize = super.sizeThatFits(size)
    guard hasText == false else { return textSize }
    let horizontalInsets = contentInsets.left + contentInsets.right
    let verticalInsets = contentInsets.top + contentInsets.bottom
    let availableSize = CGSize(width: size.width - horizontalInsets, height: size.height - verticalInsets)
    let placeholderSize = placeholderLabel.sizeThatFits(availableSize)
    let width = max(textSize.width, placeholderSize.width + horizontalInsets)
    let height = max(textSize.height, placeholderSize.height + verticalInsets)
    return CGSize(width: width, height: height)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    placeholderLabel.font = font
    let width = bounds.width - contentInsets.left - contentInsets.right
    let height = font?.lineHeight ?? 0
    placeholderLabel.frame = CGRect(x: contentInsets.left, y: contentInsets.top,
                                    width: width, height: height)
  }

  func textViewDidChange(_ textView: UITextView) {
    onChange?()
  }

  func textView(_ textView: UITextView, shouldChangeTextIn range: NSRange, replacementText text: String) -> Bool {
    return onBeforeTextChange?(range, text) ?? true
  }

  func textViewDidChangeSelection(_ textView: UITextView) {
    onChange?()
  }

  func textViewDidBeginEditing(_ textView: UITextView) {
    onFocusChange?(true)
  }

  func textViewDidEndEditing(_ textView: UITextView) {
    onFocusChange?(false)
  }
}
