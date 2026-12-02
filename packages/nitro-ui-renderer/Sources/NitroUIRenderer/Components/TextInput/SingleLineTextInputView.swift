internal import UIKit

final class SingleLineTextInputView: UITextField, NativeTextInput, UITextFieldDelegate {
  var contentInsets: UIEdgeInsets = .zero
  var caretHidden = false
  var isReadOnly = false
  var accessibilityError: String?
  var onBeforeTextChange: ((NSRange, String) -> Bool)?
  var pendingInputType: EditInputType?
  var onFocusChange: ((Bool) -> Void)?
  var onReturn: (() -> Void)?
  var onWindowChange: (() -> Void)?
  private var onChange: (() -> Void)?

  var inputText: String {
    get { return text ?? "" }
    set { text = newValue }
  }

  func observeChanges(_ listener: @escaping () -> Void) {
    onChange = listener
    delegate = self
    let action = UIAction { [weak self] _ in self?.onChange?() }
    addAction(action, for: .editingChanged)
  }

  func updatePlaceholder() {}

  func setPlaceholder(_ text: String?, color: UIColor?) {
    guard let text, let color else {
      attributedPlaceholder = nil
      placeholder = text
      return
    }
    attributedPlaceholder = NSAttributedString(string: text, attributes: [.foregroundColor: color])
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

  func textField(_ textField: UITextField, shouldChangeCharactersIn range: NSRange, replacementString string: String) -> Bool {
    return onBeforeTextChange?(range, string) ?? true
  }

  func textFieldDidChangeSelection(_ textField: UITextField) {
    onChange?()
  }

  func textFieldDidBeginEditing(_ textField: UITextField) {
    onFocusChange?(true)
  }

  func textFieldDidEndEditing(_ textField: UITextField) {
    onFocusChange?(false)
  }

  /// Returning false keeps UIKit from treating return as a newline or a default action; the hybrid decides about focus.
  func textFieldShouldReturn(_ textField: UITextField) -> Bool {
    onReturn?()
    return false
  }

  override func textRect(forBounds bounds: CGRect) -> CGRect {
    return bounds.inset(by: contentInsets)
  }

  override func editingRect(forBounds bounds: CGRect) -> CGRect {
    return bounds.inset(by: contentInsets)
  }

  override func placeholderRect(forBounds bounds: CGRect) -> CGRect {
    return bounds.inset(by: contentInsets)
  }
}
