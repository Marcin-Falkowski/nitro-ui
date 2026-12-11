import UIKit

// Test doubles for declarations NitroUISceneDelegate uses from other files and modules.
@MainActor protocol DevLoader: AnyObject {
  func bind(to scene: UIWindowScene)
  func unbind(from scene: UIWindowScene)
}

@MainActor enum NitroUIAppDelegate {
  static var devLoader: (any DevLoader)?
}

@MainActor enum RegisterRootCallback {
  static var isRegistered = false
  static func onSceneCreated(_ scene: UIWindowScene) throws -> UIWindow {
    return UIWindow(windowScene: scene)
  }
}
