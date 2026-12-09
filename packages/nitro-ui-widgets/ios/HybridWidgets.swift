package import Foundation
package import WidgetKit
internal import NitroModules

final class HybridWidgets: HybridWidgetsSpec {
  static func reloadTimelines(kind: String) throws {
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
  }

  static func reloadAllTimelines() throws {
    WidgetCenter.shared.reloadAllTimelines()
  }

  static func getAppGroup() throws -> String? {
    return AppGroup.identifier
  }

  static func setData(kind: String, json: String) throws {
    try AppGroup.defaults().set(json, forKey: AppGroup.dataKey(kind))
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
  }

  static func getData(kind: String) throws -> String? {
    return try AppGroup.defaults().string(forKey: AppGroup.dataKey(kind))
  }

  static func removeData(kind: String) throws {
    try AppGroup.defaults().removeObject(forKey: AppGroup.dataKey(kind))
    WidgetCenter.shared.reloadTimelines(ofKind: kind)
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
    // UserDefaults(suiteName:) returns a non-nil detached store without the entitlement, so check the container too.
    _ = try containerURL()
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
