// Test double for the NitroUIAppWidgets product: same public API surface the generated entry point uses,
// copied from packages/nitro-ui-widgets/extension/NitroWidgetConfiguration.swift and appPackage.ts.
import SwiftUI
import WidgetKit
import AppIntents

public enum NitroUIAppWidgets {
  public static func registerModules() {}
}

public struct StubEntry: TimelineEntry {
  public let date: Date
}

struct StubProvider: TimelineProvider {
  func placeholder(in context: Context) -> StubEntry { StubEntry(date: Date()) }
  func getSnapshot(in context: Context, completion: @escaping (StubEntry) -> Void) { completion(StubEntry(date: Date())) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<StubEntry>) -> Void) {
    completion(Timeline(entries: [StubEntry(date: Date())], policy: .never))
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
    return StaticConfiguration(kind: kind, provider: StubProvider()) { _ in Color.clear }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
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
    return AppIntentConfiguration(kind: kind, intent: intent, provider: StubIntentProvider<Intent>()) { _ in Color.clear }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}

@available(iOS 17.0, *)
struct StubIntentProvider<Intent: NitroWidgetIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> StubEntry { StubEntry(date: Date()) }
  func snapshot(for configuration: Intent, in context: Context) async -> StubEntry { StubEntry(date: Date()) }
  func timeline(for configuration: Intent, in context: Context) async -> Timeline<StubEntry> {
    _ = configuration.nitroConfiguration
    return Timeline(entries: [StubEntry(date: Date())], policy: .never)
  }
}
