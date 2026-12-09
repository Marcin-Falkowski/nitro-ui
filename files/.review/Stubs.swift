// Test double for the NitroUIAppWidgets product: same public API names and signatures the generated bundle uses,
// backed by real WidgetKit/AppIntents configurations.
@_exported import SwiftUI
@_exported import WidgetKit
@_exported import AppIntents

public enum NitroUIAppWidgets {
  public static func registerModules() {}
}

@available(iOS 17.0, *)
public protocol NitroWidgetIntent: WidgetConfigurationIntent {
  var nitroConfiguration: [String: String] { get }
}

public enum NitroWidgetParameterOptions {
  public static func options(kind: String, parameter: String) -> [(value: String, title: String)] {
    return []
  }
}

public struct StubEntry: TimelineEntry {
  public let date: Date
}

struct StubProvider: TimelineProvider {
  func placeholder(in context: Context) -> StubEntry { StubEntry(date: .now) }
  func getSnapshot(in context: Context, completion: @escaping (StubEntry) -> Void) { completion(StubEntry(date: .now)) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<StubEntry>) -> Void) { completion(Timeline(entries: [], policy: .never)) }
}

@available(iOS 17.0, *)
struct StubIntentProvider<Intent: NitroWidgetIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> StubEntry { StubEntry(date: .now) }
  func snapshot(for configuration: Intent, in context: Context) async -> StubEntry {
    _ = configuration.nitroConfiguration
    return StubEntry(date: .now)
  }
  func timeline(for configuration: Intent, in context: Context) async -> Timeline<StubEntry> {
    Timeline(entries: [], policy: .never)
  }
}

public enum NitroWidgetConfiguration {
  @MainActor
  public static func make(
    kind: String,
    displayName: String,
    description: String,
    families: [WidgetKit.WidgetFamily],
    background: String? = nil,
    registerModules: @escaping () -> Void
  ) -> some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: StubProvider()) { _ in Color.clear }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}

extension NitroWidgetConfiguration {
  @available(iOS 17.0, *)
  @MainActor
  public static func make<Intent: NitroWidgetIntent>(
    kind: String,
    displayName: String,
    description: String,
    families: [WidgetKit.WidgetFamily],
    background: String? = nil,
    intent: Intent.Type,
    registerModules: @escaping () -> Void
  ) -> some WidgetConfiguration {
    AppIntentConfiguration(kind: kind, intent: intent, provider: StubIntentProvider<Intent>()) { _ in Color.clear }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}
