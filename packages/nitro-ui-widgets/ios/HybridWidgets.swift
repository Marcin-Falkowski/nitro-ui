import Foundation
import UIKit
import WidgetKit
internal import NitroModules

final class HybridWidgets: HybridWidgetsSpec {
  static func reloadTimelines(kind: String) throws {
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
  }

  static func reloadAllTimelines() throws {
    WidgetCenter.shared.reloadAllTimelines()
  }

  static func reloadControls(kind: String) throws {
    if #available(iOS 18.0, *) {
      ControlCenter.shared.reloadControls(ofKind: kind)
    }
  }

  static func reloadAllControls() throws {
    if #available(iOS 18.0, *) {
      ControlCenter.shared.reloadAllControls()
    }
  }

  static func getAppGroup() throws -> String? {
    return AppGroup.identifier
  }

  static func setData(kind: String, json: String) throws {
    try AppGroup.defaults().set(json, forKey: AppGroup.dataKey(kind))
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
    // A control can read the same data, so it redraws too.
    try reloadControls(kind: kind)
  }

  static func getData(kind: String) throws -> String? {
    return try AppGroup.defaults().string(forKey: AppGroup.dataKey(kind))
  }

  static func removeData(kind: String) throws {
    try AppGroup.defaults().removeObject(forKey: AppGroup.dataKey(kind))
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
    // A control can read the same data, so it redraws too.
    try reloadControls(kind: kind)
  }

  static func getAppGroupPath() throws -> String? {
    guard AppGroup.identifier != nil else { return nil }
    return try AppGroup.containerURL().path
  }

  static func preloadImage(key: String, url: String, maxBytes: Double) throws -> any Promise<Void> {
    guard let source = URL(string: url) else {
      throw AppGroupError(description: "\(url) is not a valid URL.")
    }
    let destination = try AppGroup.imageURL(key)
    let promise: any Promise<Void> = .pending()
    URLSession.shared.downloadTask(with: source) { location, response, error in
      do {
        if let error { throw error }
        guard let location else { throw AppGroupError(description: "Downloading \(url) returned no file.") }
        if let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) == false {
          throw AppGroupError(description: "Downloading \(url) failed with status \(http.statusCode).")
        }
        let size = try location.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        if Double(size) > maxBytes {
          throw AppGroupError(description: "The image at \(url) is \(size) bytes, over the limit of \(Int(maxBytes)). Widgets have little memory to decode images.")
        }
        let manager = FileManager.default
        try manager.createDirectory(at: destination.deletingLastPathComponent(), withIntermediateDirectories: true)
        _ = try? manager.removeItem(at: destination)
        try manager.moveItem(at: location, to: destination)
        promise.resolve()
      } catch {
        promise.reject(error: error)
      }
    }.resume()
    return promise
  }

  static func removeImage(key: String) throws {
    let url = try AppGroup.imageURL(key)
    if FileManager.default.fileExists(atPath: url.path) {
      try FileManager.default.removeItem(at: url)
    }
  }

  static func setParameterOptions(kind: String, parameter: String, json: String) throws {
    try AppGroup.defaults().set(json, forKey: AppGroup.optionsKey(kind, parameter))
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
  }

  static func installDevBundle(url: String) throws -> any Promise<Void> {
    // Without an App Group the extension can't see the bundle, and widgets reload on rebuilds only.
    guard AppGroup.identifier != nil else {
      let promise: any Promise<Void> = .resolved()
      return promise
    }
    guard let source = URL(string: url) else { throw AppGroupError(description: "\(url) is not a valid URL.") }
    let destination = try AppGroup.devBundleURL()
    let promise: any Promise<Void> = .pending()
    URLSession.shared.downloadTask(with: source) { location, response, error in
      do {
        if let error { throw error }
        guard let location else { throw AppGroupError(description: "Downloading \(url) returned no file.") }
        if let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) == false {
          throw AppGroupError(description: "The dev server has no widgets bundle (status \(http.statusCode)).")
        }
        let manager = FileManager.default
        try manager.createDirectory(at: destination.deletingLastPathComponent(), withIntermediateDirectories: true)
        _ = try? manager.removeItem(at: destination)
        try manager.moveItem(at: location, to: destination)
        WidgetCenter.shared.reloadAllTimelines()
        promise.resolve()
      } catch {
        promise.reject(error: error)
      }
    }.resume()
    return promise
  }

  static func setOnAction(listener: any Callback<(String), Void>) throws {
    WidgetActionEvents.listen { json in listener.callAndForget(json) }
  }

  static func getPlacedWidgets() throws -> any Promise<[PlacedWidget]> {
    let promise: any Promise<[PlacedWidget]> = .pending()
    WidgetCenter.shared.getCurrentConfigurations { result in
      switch result {
      case .success(let configurations):
        promise.resolve(result: configurations.map { PlacedWidget(kind: $0.kind, family: WidgetFamily($0.family)) })
      case .failure(let error):
        promise.reject(error: error)
      }
    }
    return promise
  }
}

/// Hands actions that widget buttons and toggles performed in the extension to the app. The extension
/// appends each to a queue in the App Group and posts a Darwin notification. The app drains the queue
/// when notified, when it becomes active, and when a listener is set, so none are lost while it isn't running.
package enum WidgetActionEvents {
  private static let notification = "com.margelo.nitro-ui.widgets.action"
  private static let queueKey = "nitro-ui.widgets.actions"
  /// Bounds the queue when the app doesn't listen.
  private static let maxQueued = 50
  private static let lock = NSLock()
  nonisolated(unsafe) private static var listener: ((String) -> Void)?
  nonisolated(unsafe) private static var observing = false

  /// Called in the extension after an action ran.
  package static func record(kind: String, action: String, value: Bool?) {
    let event: [String: Any] = ["kind": kind, "action": action, "value": value.map { $0 as Any } ?? NSNull()]
    guard let data = try? JSONSerialization.data(withJSONObject: event), let json = String(data: data, encoding: .utf8) else { return }
    guard let defaults = try? AppGroup.defaults() else { return }
    lock.lock()
    var queue = defaults.stringArray(forKey: queueKey) ?? []
    queue.append(json)
    defaults.set(Array(queue.suffix(maxQueued)), forKey: queueKey)
    lock.unlock()
    CFNotificationCenterPostNotification(CFNotificationCenterGetDarwinNotifyCenter(), CFNotificationName(notification as CFString), nil, nil, true)
  }

  static func listen(_ newListener: @escaping (String) -> Void) {
    listener = newListener
    if observing == false {
      observing = true
      CFNotificationCenterAddObserver(
        CFNotificationCenterGetDarwinNotifyCenter(), nil,
        { _, _, _, _, _ in DispatchQueue.main.async { WidgetActionEvents.drain() } },
        notification as CFString, nil, .deliverImmediately
      )
      NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
        WidgetActionEvents.drain()
      }
    }
    drain()
  }

  private static func drain() {
    guard let listener, let defaults = try? AppGroup.defaults() else { return }
    lock.lock()
    let queue = defaults.stringArray(forKey: queueKey) ?? []
    defaults.removeObject(forKey: queueKey)
    lock.unlock()
    for json in queue { listener(json) }
  }
}

/// The App Group the app and its widget extension share. `nitro-ui prepare` writes its identifier
/// into both Info.plist files as `NitroUIAppGroup`.
package enum AppGroup {
  package static let identifier: String? = {
    guard let value = Bundle.main.object(forInfoDictionaryKey: "NitroUIAppGroup") as? String else { return nil }
    // An unset build setting expands to an empty string.
    return value.isEmpty ? nil : value
  }()

  package static func defaults() throws -> UserDefaults {
    guard let identifier else {
      throw AppGroupError(description: "Widget data needs an App Group. Set ios.appGroup in app.json, then run nitro-ui prepare and rebuild.")
    }
    guard let defaults = UserDefaults(suiteName: identifier) else {
      throw AppGroupError(description: "Could not open the App Group \(identifier). Check that both the app and the widget extension have the App Groups capability.")
    }
    return defaults
  }

  package static func containerURL() throws -> URL {
    guard let identifier else {
      throw AppGroupError(description: "Widget files need an App Group. Set ios.appGroup in app.json, then run nitro-ui prepare and rebuild.")
    }
    guard let url = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: identifier) else {
      throw AppGroupError(description: "Could not open the App Group container \(identifier). Check that both the app and the widget extension have the App Groups capability.")
    }
    return url
  }

  /// Matches the path JavaScript builds for `<Image source={{ key }} />`.
  static func imageURL(_ key: String) throws -> URL {
    // The characters `encodeURIComponent` leaves alone.
    let unreserved = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()")
    let name = key.addingPercentEncoding(withAllowedCharacters: unreserved) ?? key
    return try containerURL().appendingPathComponent("NitroWidgetImages", isDirectory: true).appendingPathComponent(name)
  }

  static func optionsKey(_ kind: String, _ parameter: String) -> String {
    return "nitro-ui.widgets.options.\(kind).\(parameter)"
  }

  /// The choices the app set for a `dynamic` parameter, in order. Empty without an App Group or choices.
  package static func parameterOptions(kind: String, parameter: String) -> [(value: String, title: String)] {
    guard let json = try? defaults().string(forKey: optionsKey(kind, parameter)), let data = json.data(using: .utf8) else { return [] }
    guard let items = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return [] }
    return items.compactMap { item in
      guard let value = item["value"] as? String, let title = item["title"] as? String else { return nil }
      return (value: value, title: title)
    }
  }

  /// The widgets bundle the app downloaded from the dev server. Only debug builds of the extension load it.
  package static func devBundleURL() throws -> URL {
    return try containerURL().appendingPathComponent("NitroWidgetsDev/widgets.js")
  }

  static func dataKey(_ kind: String) -> String {
    return "nitro-ui.widgets.data.\(kind)"
  }
}

package struct AppGroupError: Error, CustomStringConvertible {
  package let description: String
}

extension WidgetFamily {
  /// Maps WidgetKit's family. Shared by the app, which reads placed widgets, and the extension.
  package init(_ family: WidgetKit.WidgetFamily) {
    switch family {
    case .systemSmall: self = .small
    case .systemMedium: self = .medium
    case .systemLarge: self = .large
    case .systemExtraLarge: self = .extralarge
    case .accessoryCircular: self = .accessorycircular
    case .accessoryRectangular: self = .accessoryrectangular
    case .accessoryInline: self = .accessoryinline
    @unknown default: self = .small
    }
  }
}
