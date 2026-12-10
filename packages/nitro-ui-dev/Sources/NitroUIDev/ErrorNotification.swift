#if DEBUG
import UIKit

@MainActor
final class ErrorNotification: NSObject {
  static let shared = ErrorNotification()

  private var window: UIWindow?
  private var button: UIButton?
  private var content: UIStackView?
  private var bottomConstraint: NSLayoutConstraint?
  private var layoutObserver: CFRunLoopObserver?
  private var onPress: (() -> Void)?

  func show(errors: Int, warnings: Int, onPress: @escaping () -> Void) {
    guard let scene = DevTools.scene, scene.activationState == .foregroundActive else { return }

    if window?.windowScene !== scene { hide() }
    let isNew = window == nil
    if isNew { makeWindow(in: scene) }
    self.onPress = onPress

    var style: UIButton.Configuration
    if #available(iOS 26, *) { style = .glass() } else { style = .gray() }
    style.buttonSize = .small
    style.cornerStyle = .capsule
    style.baseForegroundColor = .label
    style.contentInsets = .zero
    button?.accessibilityLabel = "\(errors) \(errors == 1 ? "error" : "errors"), \(warnings) \(warnings == 1 ? "warning" : "warnings")"

    guard let button, let content, let window else { return }
    window.layoutIfNeeded()
    button.configuration = style
    content.arrangedSubviews.forEach { $0.removeFromSuperview() }
    if errors > 0 { content.addArrangedSubview(part(errors, name: "Error", color: .systemPink)) }
    if warnings > 0 { content.addArrangedSubview(part(warnings, name: "Warning", color: .systemYellow)) }
    updateBottomOffset()
    if isNew {
      button.alpha = 0
      button.transform = CGAffineTransform(translationX: 0, y: 12)
      window.isHidden = false
      window.layoutIfNeeded()
      updateBottomOffset()
      UIView.animate(withDuration: 0.25, delay: 0, options: .curveEaseOut) {
        button.alpha = 1
        button.transform = .identity
      }
    } else {
      // Size the new labels first, so only the pill resizes.
      content.layoutIfNeeded()
      UIView.animate(withDuration: 0.3, delay: 0, options: [.curveEaseInOut, .beginFromCurrentState]) {
        window.layoutIfNeeded()
      }
    }
  }

  func hide() {
    if let layoutObserver {
      CFRunLoopObserverInvalidate(layoutObserver)
      self.layoutObserver = nil
    }
    window?.isHidden = true
    window = nil
    button = nil
    content = nil
    bottomConstraint = nil
    onPress = nil
  }

  private func part(_ count: Int, name: String, color: UIColor) -> UIStackView {
    let dot = UIView()
    dot.backgroundColor = color
    dot.layer.cornerRadius = 4
    NSLayoutConstraint.activate([
      dot.widthAnchor.constraint(equalToConstant: 8),
      dot.heightAnchor.constraint(equalToConstant: 8),
    ])
    let label = UILabel()
    label.text = "\(count) \(name)\(count == 1 ? "" : "s")"
    label.font = .systemFont(ofSize: 14, weight: .regular)
    label.textColor = .label
    let part = UIStackView(arrangedSubviews: [dot, label])
    part.spacing = 6
    part.alignment = .center
    return part
  }

  private func makeWindow(in scene: UIWindowScene) {
    let window = PassthroughWindow(windowScene: scene)
    window.windowLevel = .normal + 2
    let controller = UIViewController()
    controller.view.backgroundColor = .clear
    window.rootViewController = controller

    let button = UIButton(type: .system)
    button.translatesAutoresizingMaskIntoConstraints = false
    button.addTarget(self, action: #selector(open), for: .touchUpInside)
    controller.view.addSubview(button)
    let content = UIStackView()
    content.spacing = 12
    content.alignment = .center
    content.isUserInteractionEnabled = false
    content.translatesAutoresizingMaskIntoConstraints = false
    button.addSubview(content)
    let bottomConstraint = button.bottomAnchor.constraint(
      equalTo: controller.view.bottomAnchor,
      constant: -(window.safeAreaInsets.bottom + 12)
    )
    NSLayoutConstraint.activate([
      button.centerXAnchor.constraint(equalTo: controller.view.centerXAnchor),
      bottomConstraint,
      button.widthAnchor.constraint(lessThanOrEqualTo: controller.view.widthAnchor, constant: -32),
      button.heightAnchor.constraint(equalToConstant: 36),
      content.centerYAnchor.constraint(equalTo: button.centerYAnchor),
      content.leadingAnchor.constraint(equalTo: button.leadingAnchor, constant: 12),
      content.trailingAnchor.constraint(equalTo: button.trailingAnchor, constant: -12),
    ])
    self.window = window
    self.button = button
    self.content = content
    self.bottomConstraint = bottomConstraint

    // Keep the pill above any visible bottom tab bar or toolbar as the app navigates or resizes.
    let observer = CFRunLoopObserverCreateWithHandler(
      kCFAllocatorDefault,
      CFRunLoopActivity.beforeWaiting.rawValue,
      true,
      0
    ) { [weak self] _, _ in
      self?.updateBottomOffset()
    }
    if let observer {
      CFRunLoopAddObserver(CFRunLoopGetMain(), observer, .commonModes)
      layoutObserver = observer
    }
  }

  private func updateBottomOffset() {
    guard let window, let bottomConstraint else { return }
    let target = -(max(window.safeAreaInsets.bottom, bottomBarInset(in: window)) + 12)
    guard abs(bottomConstraint.constant - target) > 0.5 else { return }
    bottomConstraint.constant = target
    window.layoutIfNeeded()
  }

  private func bottomBarInset(in window: UIWindow) -> CGFloat {
    guard let appWindow = DevTools.appWindow, let root = appWindow.rootViewController else { return 0 }
    var active = root
    while let presented = active.presentedViewController, presented.isBeingDismissed == false {
      active = presented
    }
    var inset: CGFloat = 0
    collectBottomBarInset(from: active, in: appWindow, target: window, inset: &inset)
    return inset
  }

  private func collectBottomBarInset(
    from controller: UIViewController,
    in appWindow: UIWindow,
    target window: UIWindow,
    inset: inout CGFloat
  ) {
    guard controller.isViewLoaded, controller.view.window === appWindow else { return }
    if let tabs = controller as? UITabBarController {
      inset = max(inset, measureBottomBar(tabs.tabBar, in: appWindow, target: window))
      if let selected = tabs.selectedViewController {
        collectBottomBarInset(from: selected, in: appWindow, target: window, inset: &inset)
      }
      return
    }
    if let navigation = controller as? UINavigationController {
      if navigation.isToolbarHidden == false, let toolbar = navigation.toolbar {
        inset = max(inset, measureBottomBar(toolbar, in: appWindow, target: window))
      }
      if let top = navigation.topViewController {
        collectBottomBarInset(from: top, in: appWindow, target: window, inset: &inset)
      }
      return
    }
    for child in controller.children {
      collectBottomBarInset(from: child, in: appWindow, target: window, inset: &inset)
    }
  }

  private func measureBottomBar(_ bar: UIView, in appWindow: UIWindow, target window: UIWindow) -> CGFloat {
    guard bar.window === appWindow, isVisible(bar, in: appWindow) else { return 0 }
    let inApp = bar.convert(bar.bounds, to: appWindow)
    let rect = window.convert(inApp, from: appWindow)
    guard rect.isNull == false, rect.isEmpty == false else { return 0 }
    // Ignore top-placed iPad tab bars and bars slid off the bottom edge.
    guard rect.minY > window.bounds.midY, rect.minY < window.bounds.maxY else { return 0 }
    let halfWidth = max(button?.bounds.width ?? 0, 120) / 2
    guard rect.maxX > window.bounds.midX - halfWidth, rect.minX < window.bounds.midX + halfWidth else { return 0 }
    return window.bounds.maxY - rect.minY
  }

  private func isVisible(_ view: UIView, in window: UIWindow) -> Bool {
    var current: UIView? = view
    while let candidate = current {
      if candidate.isHidden || candidate.alpha <= 0.01 { return false }
      if candidate === window { return true }
      current = candidate.superview
    }
    return false
  }

  @objc private func open() {
    onPress?()
  }
}
#endif
