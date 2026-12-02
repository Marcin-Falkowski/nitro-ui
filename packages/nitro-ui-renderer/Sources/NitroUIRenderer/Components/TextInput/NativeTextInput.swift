internal import UIKit

/// The UIKit surface shared by the single-line and multiline implementations.
protocol NativeTextInput: UITextInput {
  var inputText: String { get set }
  var placeholder: String? { get }
  var font: UIFont? { get set }
  var textColor: UIColor? { get set }
  var textAlignment: NSTextAlignment { get set }
  var contentInsets: UIEdgeInsets { get set }
  /// Draws no caret while true. Selection still works.
  var caretHidden: Bool { get set }
  /** Rejects user edits while keeping the text focusable and selectable. */
  var isReadOnly: Bool { get set }
  /// The error VoiceOver reads after the value, or nil while the content is valid. Reserved for the accessibility API.
  var accessibilityError: String? { get set }
  var onBeforeTextChange: ((NSRange, String) -> Bool)? { get set }
  /// What caused the edit UIKit is about to report, set while a delete key, paste or cut runs.
  var pendingInputType: EditInputType? { get set }
  var onFocusChange: ((Bool) -> Void)? { get set }
  /// Runs when a single-line input's return key is pressed. Multiline inputs report a newline edit instead.
  var onReturn: (() -> Void)? { get set }
  var onWindowChange: (() -> Void)? { get set }

  func observeChanges(_ listener: @escaping () -> Void)
  func updatePlaceholder()
  func setPlaceholder(_ text: String?, color: UIColor?)
  func apply(traits: InputTraits)
}

/// Keyboard and autofill settings resolved from the web-style props.
struct InputTraits: Equatable {
  var keyboardType: UIKeyboardType = .default
  var returnKeyType: UIReturnKeyType = .default
  var autocapitalizationType: UITextAutocapitalizationType = .sentences
  var autocorrectionType: UITextAutocorrectionType = .default
  var spellCheckingType: UITextSpellCheckingType = .default
  var textContentType: UITextContentType?
  var isSecureTextEntry = false
  /// Replaces the keyboard with an empty input view, for read-only inputs and inputMode none.
  var hidesKeyboard = false
}

extension NativeTextInput {
  /// Runs a UIKit action with the input type its edit reports. The outermost action wins,
  /// so a forward delete that UIKit performs through deleteBackward still reports forward.
  func withInputType<T>(_ inputType: EditInputType, _ action: () -> T) -> T {
    guard pendingInputType == nil else { return action() }
    pendingInputType = inputType
    defer { pendingInputType = nil }
    return action()
  }
}

/// Whether a hardware key press is forward delete.
func isForwardDelete(_ presses: Set<UIPress>) -> Bool {
  return presses.contains { $0.key?.keyCode == .keyboardDeleteForward }
}
