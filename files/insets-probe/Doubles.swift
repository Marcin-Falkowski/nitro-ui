import UIKit

struct EdgeInsets {
  var top: Double
  var right: Double
  var bottom: Double
  var left: Double
  init(top: Double, right: Double, bottom: Double, left: Double) {
    self.top = top; self.right = right; self.bottom = bottom; self.left = left
  }
  init(_ i: UIEdgeInsets) {
    self.init(top: Double(i.top), right: Double(i.right), bottom: Double(i.bottom), left: Double(i.left))
  }
}

struct Size {
  var width: Double
  var height: Double
}

final class NativeCallback {
  let body: () -> Void
  init(_ body: @escaping () -> Void) { self.body = body }
  static func native(_ body: @escaping () -> Void) -> NativeCallback { NativeCallback(body) }
}

struct ListenerSubscription {
  let remove: NativeCallback
  init(remove: NativeCallback) { self.remove = remove }
}

enum ModifierKey { case command, alternate, control, shift }

extension Array where Element == ModifierKey {
  func toUIKeyModifierFlags() -> UIKeyModifierFlags { [] }
}

final class KeyboardInsets {
  init(root: UIView) {}
  var inset: Double { 0 }
  func emit() {}
}

final class SafeAreaInsetsListeners {
  private var listeners: [UUID: (EdgeInsets) -> Void] = [:]
  func add(_ listener: @escaping (EdgeInsets) -> Void) -> ListenerSubscription {
    let id = UUID()
    listeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in self?.listeners.removeValue(forKey: id) })
  }
  func emit(_ insets: EdgeInsets) {
    for l in Array(listeners.values) { l(insets) }
  }
}

final class SizeListeners {
  private var listeners: [UUID: (Size) -> Void] = [:]
  func add(_ listener: @escaping (Size) -> Void) -> ListenerSubscription {
    let id = UUID()
    listeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in self?.listeners.removeValue(forKey: id) })
  }
  func emit(_ size: Size) {
    for l in Array(listeners.values) { l(size) }
  }
}
