import SwiftUI
import WidgetKit
import AppIntents

// Stand-in for the NitroUIAppWidgets product, with the same public API the generated entry point uses.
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

public struct NitroWidgetEntry: TimelineEntry {
  public let date: Date
}

struct StubProvider: TimelineProvider {
  func placeholder(in context: Context) -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func getSnapshot(in context: Context, completion: @escaping (NitroWidgetEntry) -> Void) { completion(NitroWidgetEntry(date: Date())) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<NitroWidgetEntry>) -> Void) {
    completion(Timeline(entries: [NitroWidgetEntry(date: Date())], policy: .never))
  }
}

@available(iOS 17.0, *)
struct StubIntentProvider<Intent: NitroWidgetIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func snapshot(for configuration: Intent, in context: Context) async -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func timeline(for configuration: Intent, in context: Context) async -> Timeline<NitroWidgetEntry> {
    Timeline(entries: [NitroWidgetEntry(date: Date())], policy: .never)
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
    return StaticConfiguration(kind: kind, provider: StubProvider()) { entry in
      Text(entry.date, style: .time)
    }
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
    return AppIntentConfiguration(kind: kind, intent: intent, provider: StubIntentProvider<Intent>()) { entry in
      Text(entry.date, style: .time)
    }
    .configurationDisplayName(displayName)
    .description(description)
    .supportedFamilies(families)
  }
}
