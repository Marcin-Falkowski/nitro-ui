public import Foundation
public import UIKit

/// Delivers URLs that open the app, such as deep links from widgets, to modules like nitro-links
/// without them depending on the runtime. Modules talk to it through NotificationCenter:
/// they observe ``openURL`` and post ``replay`` once, which re-posts the URL that launched the app.
@MainActor
public enum IncomingURLs {
  /// Posted on the main thread with the URL string under ``urlKey``.
  public static let openURL = Notification.Name("NitroUIOpenURL")
  /// Post this after observing ``openURL`` to receive the launch URL, if the app has one.
  public static let replay = Notification.Name("NitroUIReplayURLs")
  public static let urlKey = "url"

  private static var launchURL: URL?
  private static var observer: (any NSObjectProtocol)?

  static func receive(_ url: URL, launching: Bool) {
    startReplaying()
    if launching { launchURL = url }
    NotificationCenter.default.post(name: openURL, object: nil, userInfo: [urlKey: url.absoluteString])
  }

  static func receive(_ options: UIScene.ConnectionOptions) {
    startReplaying()
    if let url = options.urlContexts.first?.url ?? options.userActivities.first(where: isBrowsing)?.webpageURL {
      receive(url, launching: true)
    }
  }

  private static func isBrowsing(_ activity: NSUserActivity) -> Bool {
    return activity.activityType == NSUserActivityTypeBrowsingWeb
  }

  private static func startReplaying() {
    if observer != nil { return }
    observer = NotificationCenter.default.addObserver(forName: replay, object: nil, queue: nil) { _ in
      MainActor.assumeIsolated {
        guard let url = launchURL else { return }
        NotificationCenter.default.post(name: openURL, object: nil, userInfo: [urlKey: url.absoluteString])
      }
    }
  }
}
