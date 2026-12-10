import UIKit

func log(_ s: String) { fputs(s + "\n", stderr); fflush(stderr) }
func after(_ t: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + t, execute: f) }

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool { true }
  func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: "Default", sessionRole: session.role)
    c.delegateClass = SceneDelegate.self
    return c
  }
}

@objc(SceneDelegate)
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  let vc = CustomViewController()
  let nav = UINavigationController()
  let scroll = UIScrollView()
  var emits: [EdgeInsets] = []
  var sub: ListenerSubscription?
  var seen: [CGFloat] = []
  var failures = 0
  var start: CGFloat = 0

  var actualTop: Double { Double(vc.view.safeAreaInsets.top) }
  var lastTop: Double { emits.last?.top ?? -1 }
  func react() -> String { reactTop(vc).map { "\($0)" } ?? "n/a" }

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let ws = scene as? UIWindowScene else { return }
    let w = UIWindow(windowScene: ws)
    window = w
    sub = vc.addOnSafeAreaInsetsChangedListener { [unowned self] i in
      self.emits.append(i)
      log("EMIT top=\(i.top) bottom=\(i.bottom)")
    }
    nav.navigationBar.prefersLargeTitles = true
    vc.title = "Large Title"
    vc.navigationItem.largeTitleDisplayMode = .always
    vc.view.backgroundColor = .systemBackground
    scroll.frame = vc.view.bounds
    scroll.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    scroll.contentSize = CGSize(width: ws.screen.bounds.width, height: 6000)
    scroll.alwaysBounceVertical = true
    vc.view.addSubview(scroll)
    vc.setContentScrollView(scroll, for: .top)
    nav.setViewControllers([vc], animated: false)
    w.rootViewController = nav
    w.makeKeyAndVisible()
    after(2) { self.initial() }
  }

  func step(_ ys: [CGFloat], _ done: @escaping () -> Void) {
    guard let y = ys.first else { done(); return }
    scroll.contentOffset = CGPoint(x: 0, y: y)
    after(0.02) {
      self.seen.append(self.vc.view.safeAreaInsets.top)
      self.step(Array(ys.dropFirst()), done)
    }
  }

  func initial() {
    start = scroll.contentOffset.y
    let ok = !emits.isEmpty && abs(lastTop - actualTop) < 0.5
    if !ok { failures += 1 }
    log("RESULT initial actualTop=\(actualTop) offset=\(start) navBarHeight=\(nav.navigationBar.frame.height) emittedTops=\(emits.map { $0.top }) reactTop=\(react()) \(ok ? "PASS" : "FAIL")")
    collapse()
  }

  func collapse() {
    let top0 = actualTop
    let n0 = emits.count
    seen = []
    step(stride(from: start, through: start + 300, by: 5).map { $0 }) {
      after(0.5) {
        let top1 = self.actualTop
        log("RESULT collapse actualTopBefore=\(top0) actualTopAfter=\(top1) distinctTopsSeen=\(Set(self.seen).count) emitsDuringCollapse=\(self.emits.count - n0) lastEmittedTop=\(self.lastTop) reactTop=\(self.react())")
        log("CHECK collapse_happened=\(top1 < top0 - 0.5 ? "yes" : "no(inconclusive)")")
        self.hide()
      }
    }
  }

  func hide() {
    let n = emits.count
    nav.setNavigationBarHidden(true, animated: false)
    after(0.5) {
      let ok = self.emits.count > n && abs(self.lastTop - self.actualTop) < 0.5
      if !ok { self.failures += 1 }
      log("RESULT hideBarWhileCollapsed emits=\(self.emits.count - n) lastEmittedTop=\(self.lastTop) actualTop=\(self.actualTop) reactTop=\(self.react()) \(ok ? "PASS" : "FAIL")")
      self.show()
    }
  }

  func show() {
    let n = emits.count
    nav.setNavigationBarHidden(false, animated: false)
    after(0.5) {
      let ok = self.emits.count > n && abs(self.lastTop - self.actualTop) < 0.5
      if !ok { self.failures += 1 }
      log("RESULT showBar emits=\(self.emits.count - n) lastEmittedTop=\(self.lastTop) actualTop=\(self.actualTop) reactTop=\(self.react()) \(ok ? "PASS" : "FAIL")")
      self.expand()
    }
  }

  func expand() {
    let n = emits.count
    let top0 = actualTop
    seen = []
    step(stride(from: scroll.contentOffset.y, through: start, by: -5).map { $0 }) {
      after(0.5) {
        log("RESULT expand actualTopBefore=\(top0) actualTopAfter=\(self.actualTop) distinctTopsSeen=\(Set(self.seen).count) emitsDuringExpand=\(self.emits.count - n) lastEmittedTop=\(self.lastTop) reactTop=\(self.react())")
        if let r = reactTop(self.vc), abs(r - self.lastTop) > 0.5 {
          self.failures += 1
          log("RESULT reactTopConsistency FAIL reactTop=\(r) lastEmitted=\(self.lastTop)")
        }
        log("DONE failures=\(self.failures) totalEmits=\(self.emits.count)")
        after(0.5) { exit(0) }
      }
    }
  }
}
