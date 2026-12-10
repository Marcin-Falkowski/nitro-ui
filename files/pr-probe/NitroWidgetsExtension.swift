import SwiftUI
import WidgetKit
import AppIntents

// Stand-in mirroring the public API of packages/nitro-ui-widgets/extension/NitroWidgetConfiguration.swift.
public struct NitroStubEntry: TimelineEntry {
  public let date: Date
  public init(date: Date) { self.date = date }
}

struct NitroStubProvider: TimelineProvider {
  func placeholder(in context: Context) -> NitroStubEntry { NitroStubEntry(date: Date()) }
  func getSnapshot(in context: Context, completion: @escaping (NitroStubEntry) -> Void) { completion(NitroStubEntry(date: Date())) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<NitroStubEntry>) -> Void) {
    completion(Timeline(entries: [NitroStubEntry(date: Date())], policy: .never))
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
    return StaticConfiguration(kind: kind, provider: NitroStubProvider()) { _ in Text("x") }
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

@available(iOS 17.0, *)
struct NitroStubIntentProvider<Intent: NitroWidgetIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> NitroStubEntry { NitroStubEntry(date: Date()) }
  func snapshot(for configuration: Intent, in context: Context) async -> NitroStubEntry { NitroStubEntry(date: Date()) }
  func timeline(for configuration: Intent, in context: Context) async -> Timeline<NitroStubEntry> {
    Timeline(entries: [NitroStubEntry(date: Date())], policy: .never)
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
    return AppIntentConfiguration(kind: kind, intent: intent, provider: NitroStubIntentProvider<Intent>()) { _ in Text("x") }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}
