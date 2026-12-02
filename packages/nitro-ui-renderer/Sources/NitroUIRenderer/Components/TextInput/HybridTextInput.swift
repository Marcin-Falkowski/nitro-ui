internal import Foundation
internal import NitroModules
internal import UIKit
internal import NitroLayout

final class HybridTextInput<InputView: UIView & NativeTextInput>: HybridTextInputSpec {
  typealias AllowedChildrenType = Never

  let view: InputView
  let layoutNode: LayoutNode
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let multiline: Bool

  private var pendingText: String?
  private var pendingSelection: TextRange?
  private var pendingFocus = false
  private var compositionStartText: String?
  private var beforeTextChange: (any Callback<TextInputEdit, TextInputEditResult>)?
  private var isApplyingText = false
  private var lastChange: TextInputChange
  private var needsStyleUpdate = true
  private var needsTraitsUpdate = true
  private var resolvedPlaceholderColor: UIColor?
  private var listeners: [UUID: any Callback<TextInputChange, Void>] = [:]
  private var layoutListeners: [UUID: any Callback<(), Void>] = [:]
  private var selectionListeners: [UUID: any Callback<TextInputChange, Void>] = [:]
  private var focusListeners: [UUID: any Callback<Bool, Void>] = [:]
  private var submitListeners: [UUID: any Callback<TextInputChange, Void>] = [:]

  init(view: InputView, multiline: Bool) throws {
    self.view = view
    self.multiline = multiline
    layoutNode = view.makeMeasuredLayoutNode()
    lastChange = Self.getChange(for: view)
    try super.init()
    view.font = .systemFont(ofSize: Self.defaultFontSize)
    view.backgroundColor = .clear
    view.onBeforeTextChange = { [weak self] range, replacement in
      return self?.shouldChangeText(in: range, replacement: replacement) ?? true
    }
    view.onFocusChange = { [weak self] focused in self?.focusChanged(focused) }
    view.onReturn = { [weak self] in
      guard let self else { return }
      self.submit(blurs: self.submitBehavior == .blurandsubmit)
    }
    view.onWindowChange = { [weak self] in self?.focusIfPending() }
    view.observeChanges { [weak self] in self?.didChange() }
    updateAccessibility()
  }

  private static var defaultFontSize: CGFloat { 17 }

  // MARK: State

  var text: String {
    return view.inputText
  }

  var selectedTextRange: TextRange? {
    return view.textRangeOffsets(view.selectedTextRange)
  }

  var markedTextRange: TextRange? {
    return view.textRangeOffsets(view.markedTextRange)
  }

  var isFocused: Bool {
    return view.isFirstResponder
  }

  var placeholder: String? {
    get { return view.placeholder }
    set {
      guard view.placeholder != newValue else { return }
      view.setPlaceholder(newValue, color: resolvedPlaceholderColor)
      updateAccessibility()
      invalidateLayout()
    }
  }

  // MARK: Style

  var color: Double? { didSet { needsStyleUpdate = true } }
  var placeholderColor: Double? { didSet { needsStyleUpdate = true } }
  var fontSize: Double? { didSet { needsStyleUpdate = true } }
  var fontWeight: FontWeight? { didSet { needsStyleUpdate = true } }
  var font: String? { didSet { needsStyleUpdate = true } }
  var textAlign: TextAlignment? { didSet { needsStyleUpdate = true } }
  var selectionColor: Double? { didSet { needsStyleUpdate = true } }
  var caretHidden: Bool? {
    didSet { view.caretHidden = caretHidden == true }
  }

  // MARK: Keyboard and behavior

  var inputMode: InputMode? { didSet { needsTraitsUpdate = true } }
  var autoCapitalize: AutoCapitalize? { didSet { needsTraitsUpdate = true } }
  var autoCorrect: Bool? { didSet { needsTraitsUpdate = true } }
  var spellCheck: Bool? { didSet { needsTraitsUpdate = true } }
  var secureTextEntry: Bool? { didSet { needsTraitsUpdate = true } }
  var autoComplete: AutoComplete? { didSet { needsTraitsUpdate = true } }
  var enterKeyHint: EnterKeyHint? { didSet { needsTraitsUpdate = true } }
  var readOnly: Bool? {
    didSet {
      view.isReadOnly = readOnly == true
      needsTraitsUpdate = true
    }
  }
  var maxLength: Double?
  var submitBehavior: SubmitBehavior?
  var selectTextOnFocus: Bool?

  /// A multiline input inserts newlines unless submitBehavior asks it to submit.
  private var multilineSubmits: Bool {
    return multiline && submitBehavior != nil && submitBehavior != .newline
  }

  func afterUpdate() throws {
    if needsStyleUpdate {
      try applyStyle()
      needsStyleUpdate = false
    }
    if needsTraitsUpdate {
      guard secureTextEntry != true || multiline == false else {
        throw RuntimeError("secureTextEntry requires a single-line TextInput.")
      }
      if let maxLength, maxLength < 0 || Int(exactly: maxLength) == nil {
        throw RuntimeError("maxLength must be a nonnegative integer.")
      }
      view.apply(traits: resolvedTraits())
      needsTraitsUpdate = false
    }
  }

  private func applyStyle() throws {
    let size = fontSize ?? Double(Self.defaultFontSize)
    guard size.isFinite && size > 0 else {
      throw RuntimeError("fontSize must be a positive, finite number.")
    }
    let resolvedFont: UIFont
    if let font {
      resolvedFont = try AssetFonts.load(name: font, size: size)
    } else {
      resolvedFont = .systemFont(ofSize: size, weight: (fontWeight ?? .regular).toUIFontWeight())
    }
    let textColor = try color.map(Self.makeColor) ?? .label
    resolvedPlaceholderColor = try placeholderColor.map(Self.makeColor)
    let tint = try selectionColor.map(Self.makeColor)

    let fontChanged = view.font != resolvedFont
    view.font = resolvedFont
    view.textColor = textColor
    view.tintColor = tint
    view.textAlignment = resolvedAlignment()
    view.setPlaceholder(view.placeholder, color: resolvedPlaceholderColor)
    if fontChanged {
      invalidateLayout()
    }
  }

  private static func makeColor(_ value: Double) throws -> UIColor {
    guard let rgba = UInt32(exactly: value) else {
      throw RuntimeError("TextInput colors must be integers in 0xRRGGBBAA format.")
    }
    return UIColor(rgba: rgba)
  }

  private func resolvedAlignment() -> NSTextAlignment {
    let rightToLeft = view.effectiveUserInterfaceLayoutDirection == .rightToLeft
    switch textAlign {
    case .center: return .center
    case .start: return rightToLeft ? .right : .left
    case .end: return rightToLeft ? .left : .right
    case .justify: return .justified
    case nil: return .natural
    }
  }

  private func resolvedTraits() -> InputTraits {
    var traits = InputTraits()
    switch inputMode {
    case .decimal: traits.keyboardType = .decimalPad
    case .numeric: traits.keyboardType = .numberPad
    case .tel: traits.keyboardType = .phonePad
    case .search: traits.keyboardType = .webSearch
    case .email: traits.keyboardType = .emailAddress
    case .url: traits.keyboardType = .URL
    case nil, .some(InputMode.none), .text: traits.keyboardType = .default
    }
    switch enterKeyHint {
    case .done: traits.returnKeyType = .done
    case .go: traits.returnKeyType = .go
    case .next: traits.returnKeyType = .next
    case .search: traits.returnKeyType = .search
    case .send: traits.returnKeyType = .send
    case .enter, .previous, nil: traits.returnKeyType = .default
    }
    switch autoCapitalize {
    case .some(AutoCapitalize.none): traits.autocapitalizationType = .none
    case .words: traits.autocapitalizationType = .words
    case .characters: traits.autocapitalizationType = .allCharacters
    case .sentences, nil: traits.autocapitalizationType = .sentences
    }
    traits.autocorrectionType = autoCorrect.map { $0 ? .yes : .no } ?? .default
    traits.spellCheckingType = spellCheck.map { $0 ? .yes : .no } ?? .default
    traits.textContentType = autoComplete.flatMap(Self.contentType)
    traits.isSecureTextEntry = secureTextEntry == true
    traits.hidesKeyboard = readOnly == true || inputMode == InputMode.none
    return traits
  }

  /// iOS 16 has no content types for card expiry, security code or birth date, so those tokens do nothing there.
  private static func contentType(_ token: AutoComplete) -> UITextContentType? {
    switch token {
    case .off: return nil
    case .tel: return .telephoneNumber
    case .email: return .emailAddress
    case .name: return .name
    case .givenName: return .givenName
    case .additionalName: return .middleName
    case .familyName: return .familyName
    case .username: return .username
    case .currentPassword: return .password
    case .newPassword: return .newPassword
    case .oneTimeCode: return .oneTimeCode
    case .streetAddress: return .fullStreetAddress
    case .addressLevel1: return .addressState
    case .addressLevel2: return .addressCity
    case .postalCode: return .postalCode
    case .countryName: return .countryName
    case .ccNumber: return .creditCardNumber
    case .ccExp, .ccExpMonth, .ccExpYear, .ccCsc, .bday, .bdayDay, .bdayMonth, .bdayYear:
      guard #available(iOS 17.0, *) else { return nil }
      switch token {
      case .ccExp: return .creditCardExpiration
      case .ccExpMonth: return .creditCardExpirationMonth
      case .ccExpYear: return .creditCardExpirationYear
      case .ccCsc: return .creditCardSecurityCode
      case .bday: return .birthdate
      case .bdayDay: return .birthdateDay
      case .bdayMonth: return .birthdateMonth
      default: return .birthdateYear
      }
    }
  }

  // MARK: Methods

  func setText(text: String, selection: TextRange?) throws {
    if view.markedTextRange != nil {
      pendingText = text
      pendingSelection = selection
      return
    }
    pendingText = nil
    pendingSelection = nil
    let range = try selection.map(Self.offsets)
    if self.text == text {
      if let range { applySelection(range) }
      return
    }
    compositionStartText = nil
    replaceText(text: text, selection: range)
    lastChange = Self.getChange(for: view)
    invalidateLayout()
  }

  func setSelection(start: Double, end: Double) throws {
    guard view.markedTextRange == nil else { return }
    applySelection(try Self.offsets(TextRange(start: start, end: end)))
  }

  func setOnBeforeTextChange(callback: (any Callback<TextInputEdit, TextInputEditResult>)?) throws {
    beforeTextChange = callback
  }

  /// The one native path into focus, used by focus(), autoFocus and focus deferred until the view is in a window.
  func focus() throws -> Bool {
    guard view.window != nil else {
      // A freshly created input is not in a window yet; focus once it is.
      pendingFocus = true
      return false
    }
    pendingFocus = false
    KeyboardDismissal.shared.restoreInput(for: view)
    return view.becomeFirstResponder()
  }

  /// The one native path out of focus, used by blur() and blurAndSubmit.
  func blur() throws -> Bool {
    pendingFocus = false
    view.resignFirstResponder()
    return view.isFirstResponder == false
  }

  private func focusIfPending() {
    guard pendingFocus, view.window != nil else { return }
    DispatchQueue.main.async { [weak self] in
      guard let self, self.pendingFocus else { return }
      _ = try? self.focus()
    }
  }

  // MARK: Editing

  private struct Decision {
    let text: String
    let selection: (Int, Int)?
  }

  /// Integer offsets ordered start to end. Clamping happens where they are applied.
  private static func offsets(_ range: TextRange) throws -> (Int, Int) {
    guard let start = Int(exactly: range.start), let end = Int(exactly: range.end) else {
      throw RuntimeError("Selection offsets must be integers.")
    }
    return (min(start, end), max(start, end))
  }

  private func decide(_ edit: TextInputEdit) -> Decision {
    guard let beforeTextChange else { return Decision(text: edit.proposedText, selection: nil) }
    do {
      let result = try beforeTextChange.callSync(edit)
      return Decision(text: result.text, selection: try result.selection.map(Self.offsets))
    } catch {
      UIErrorHandler.report(error)
      return Decision(text: edit.text, selection: nil)
    }
  }

  private func shouldChangeText(in range: NSRange, replacement: String) -> Bool {
    guard isApplyingText == false else { return true }
    if view.isReadOnly { return false }
    if multilineSubmits && replacement == "\n" {
      submit(blurs: submitBehavior == .blurandsubmit)
      return false
    }
    guard view.markedTextRange == nil, beforeTextChange != nil || maxLength != nil else { return true }
    let currentText = text
    let proposedText = (currentText as NSString).replacingCharacters(in: range, with: replacement)
    let edit = TextInputEdit(
      text: currentText,
      proposedText: proposedText,
      range: TextRange(start: Double(range.location), end: Double(range.location + range.length)),
      insertedText: replacement,
      inputType: view.pendingInputType ?? Self.inferredInputType(replacement),
      selection: selectedTextRange
    )
    let decision = decide(limited(edit))
    if decision.selection == nil {
      if decision.text == proposedText { return true }
      if decision.text == currentText { return false }
    }
    let editEnd = range.location + replacement.utf16.count
    replaceText(text: decision.text, selection: decision.selection ?? Self.caret(after: editEnd, proposed: proposedText, accepted: decision.text))
    didChange()
    return false
  }

  /// Cuts the insertion so the result has at most maxLength UTF-16 units, never splitting a surrogate pair.
  private func limited(_ edit: TextInputEdit) -> TextInputEdit {
    guard let maxLength, let limit = Int(exactly: maxLength), edit.proposedText.utf16.count > limit else { return edit }
    let start = Int(edit.range.start)
    let end = Int(edit.range.end)
    let inserted = Array(edit.insertedText.utf16)
    var room = min(inserted.count, max(0, limit - (edit.text.utf16.count - (end - start))))
    if room > 0, UTF16.isLeadSurrogate(inserted[room - 1]) { room -= 1 }
    let insertedText = String(decoding: inserted[0..<room], as: UTF16.self)
    let proposedText = (edit.text as NSString).replacingCharacters(in: NSRange(location: start, length: end - start), with: insertedText)
    return TextInputEdit(text: edit.text, proposedText: proposedText, range: edit.range, insertedText: insertedText, inputType: edit.inputType, selection: edit.selection)
  }

  /// The input type of an edit no UIKit action announced: typing, a newline, or a backspace.
  private static func inferredInputType(_ replacement: String) -> EditInputType {
    if replacement.isEmpty { return .deletecontentbackward }
    if replacement == "\n" { return .insertlinebreak }
    return .inserttext
  }

  /// The caret follows the edit, shifted by however much the decision grew or shrank the text.
  private static func caret(after editEnd: Int, proposed: String, accepted: String) -> (Int, Int) {
    let caret = max(0, editEnd + accepted.utf16.count - proposed.utf16.count)
    return (caret, caret)
  }

  private func finishCompositionIfNeeded(previousText: String) {
    if view.markedTextRange != nil {
      if compositionStartText == nil {
        compositionStartText = previousText
      }
      return
    }
    guard let startText = compositionStartText else { return }
    compositionStartText = nil
    let proposedText = text
    guard proposedText != startText else { return }
    if view.isReadOnly {
      replaceText(text: startText, selection: nil)
      return
    }
    guard beforeTextChange != nil || maxLength != nil else { return }
    let change = Self.difference(from: startText, to: proposedText)
    let edit = TextInputEdit(
      text: startText,
      proposedText: proposedText,
      range: TextRange(start: Double(change.start), end: Double(change.end)),
      insertedText: change.inserted,
      inputType: .insertcompositiontext,
      selection: nil
    )
    let decision = decide(limited(edit))
    guard decision.text != proposedText || decision.selection != nil else { return }
    let editEnd = change.start + change.inserted.utf16.count
    replaceText(text: decision.text, selection: decision.selection ?? Self.caret(after: editEnd, proposed: proposedText, accepted: decision.text))
  }

  /// The smallest UTF-16 range of old that new replaces, never splitting a surrogate pair.
  private static func difference(from old: String, to new: String) -> (start: Int, end: Int, inserted: String) {
    let a = Array(old.utf16)
    let b = Array(new.utf16)
    var prefix = 0
    while prefix < a.count, prefix < b.count, a[prefix] == b[prefix] { prefix += 1 }
    if prefix > 0, UTF16.isLeadSurrogate(a[prefix - 1]) { prefix -= 1 }
    var suffix = 0
    while suffix < a.count - prefix, suffix < b.count - prefix, a[a.count - 1 - suffix] == b[b.count - 1 - suffix] { suffix += 1 }
    if suffix > 0, UTF16.isTrailSurrogate(a[a.count - suffix]) { suffix -= 1 }
    let inserted = String(decoding: b[prefix..<(b.count - suffix)], as: UTF16.self)
    return (prefix, a.count - suffix, inserted)
  }

  /// The one path for text changed by code: setText, transformed edits and confirmed composition.
  /// Replaces the text without asking the hook. A nil selection keeps the current offsets.
  /// An accessibility layer announces programmatic changes from here; UIKit does not.
  private func replaceText(text: String, selection: (Int, Int)?) {
    isApplyingText = true
    defer { isApplyingText = false }
    let range = selection ?? view.selectedTextRange.map {
      (view.offset(from: view.beginningOfDocument, to: $0.start), view.offset(from: view.beginningOfDocument, to: $0.end))
    }
    view.inputText = text
    if let range { select(range) }
    view.updatePlaceholder()
  }

  private func applySelection(_ range: (Int, Int)) {
    isApplyingText = true
    defer { isApplyingText = false }
    select(range)
    lastChange = Self.getChange(for: view)
  }

  private func select(_ range: (Int, Int)) {
    let length = text.utf16.count
    let start = min(max(range.0, 0), length)
    let end = min(max(range.1, 0), length)
    if let startPosition = view.position(from: view.beginningOfDocument, offset: start),
       let endPosition = view.position(from: view.beginningOfDocument, offset: end) {
      view.selectedTextRange = view.textRange(from: startPosition, to: endPosition)
    }
  }

  // MARK: Accessibility

  /// Describes this input to VoiceOver. A View-level accessibility API extends this.
  private func updateAccessibility() {
    // UITextField reads its own placeholder. UITextView does not, so a multiline input is named by it.
    if multiline {
      view.accessibilityLabel = view.placeholder
    }
  }

  // MARK: Focus and submit

  private func focusChanged(_ focused: Bool) {
    if focused == false {
      pendingFocus = false
    } else if selectTextOnFocus == true {
      // UIKit places the caret after didBeginEditing, so the selection waits a turn.
      DispatchQueue.main.async { [weak self] in
        guard let self, self.view.isFirstResponder else { return }
        self.view.selectedTextRange = self.view.textRange(from: self.view.beginningOfDocument, to: self.view.endOfDocument)
      }
    }
    // Asynchronous, so a focus() or blur() called from JS does not re-enter JS.
    for listener in Array(focusListeners.values) {
      listener.callAndForget(focused)
    }
  }

  private func submit(blurs: Bool) {
    let change = Self.getChange(for: view)
    for listener in Array(submitListeners.values) {
      listener.callAndForget(change)
    }
    if blurs {
      _ = try? blur()
    }
  }

  // MARK: Layout

  func setFrame(frame: Frame) throws {
    view.contentInsets = layoutNode.contentInsets
    view.bounds.size = CGSize(width: frame.width, height: frame.height)
    view.center = CGPoint(x: frame.x + frame.width / 2, y: frame.y + frame.height / 2)
  }

  private func invalidateLayout() {
    NLMarkDirty(layoutNode.ref)
    for listener in Array(layoutListeners.values) {
      do {
        try listener.callSync()
      } catch {
        UIErrorHandler.report(error)
      }
    }
  }

  // MARK: Listeners

  func addOnTextChangedListener(listener: any Callback<TextInputChange, Void>) throws -> ListenerSubscription {
    return subscribe(listener, to: \.listeners)
  }

  func addOnSelectionChangedListener(listener: any Callback<TextInputChange, Void>) throws -> ListenerSubscription {
    return subscribe(listener, to: \.selectionListeners)
  }

  func addOnFocusChangedListener(listener: any Callback<Bool, Void>) throws -> ListenerSubscription {
    return subscribe(listener, to: \.focusListeners)
  }

  func addOnSubmitEditingListener(listener: any Callback<TextInputChange, Void>) throws -> ListenerSubscription {
    return subscribe(listener, to: \.submitListeners)
  }

  func addOnLayoutInvalidatedListener(listener: any Callback<(), Void>) throws -> ListenerSubscription {
    return subscribe(listener, to: \.layoutListeners)
  }

  private func subscribe<Listener>(_ listener: Listener, to list: ReferenceWritableKeyPath<HybridTextInput, [UUID: Listener]>) -> ListenerSubscription {
    let id = UUID()
    self[keyPath: list][id] = listener
    let remove: any Callback<(), Void> = .native { [weak self] in
      self?[keyPath: list].removeValue(forKey: id)
    }
    return ListenerSubscription(remove: remove)
  }

  // MARK: Changes

  private static func getChange(for view: InputView) -> TextInputChange {
    let selectedTextRange = view.textRangeOffsets(view.selectedTextRange)
    let markedTextRange = view.textRangeOffsets(view.markedTextRange)
    return TextInputChange(text: view.inputText, selectedTextRange: selectedTextRange, markedTextRange: markedTextRange)
  }

  private func didChange() {
    guard isApplyingText == false else { return }
    finishCompositionIfNeeded(previousText: lastChange.text)
    view.updatePlaceholder()
    let change = Self.getChange(for: view)
    let previousChange = lastChange
    guard change != previousChange else { return }
    lastChange = change
    let markedTextChanged = change.markedTextRange != previousChange.markedTextRange
    if change.text != previousChange.text || markedTextChanged {
      emit(change, to: listeners)
    }
    if change.selectedTextRange != previousChange.selectedTextRange || markedTextChanged {
      emit(change, to: selectionListeners)
    }
    if change.text != previousChange.text {
      invalidateLayout()
    }
    if view.markedTextRange == nil, let pendingText {
      do {
        try setText(text: pendingText, selection: pendingSelection)
      } catch {
        UIErrorHandler.report(error)
      }
    }
  }

  private func emit(_ change: TextInputChange, to listeners: [UUID: any Callback<TextInputChange, Void>]) {
    for listener in Array(listeners.values) {
      do {
        try listener.callSync(change)
      } catch {
        UIErrorHandler.report(error)
      }
    }
  }
}
