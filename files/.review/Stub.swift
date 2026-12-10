// Test double of NitroUIAppWidgets with the public signatures at head.
import SwiftUI
import WidgetKit
import AppIntents

public func registerModules() {}

public struct NitroWidgetEntry: TimelineEntry {
  public let date: Date
}

struct StubProvider: TimelineProvider {
  func placeholder(in context: Context) -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func getSnapshot(in context: Context, completion: @escaping (NitroWidgetEntry) -> Void) { completion(NitroWidgetEntry(date: Date())) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<NitroWidgetEntry>) -> Void) { completion(Timeline(entries: [], policy: .never)) }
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
    StaticConfiguration(kind: kind, provider: StubProvider()) { _ in EmptyView() }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}

@available(iOS 17.0, *)
public protocol NitroWidgetIntent: WidgetConfigurationIntent {
  var nitroConfiguration: [String: String] { get }
}

@available(iOS 17.0, *)
struct StubIntentProvider<Intent: NitroWidgetIntent>: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func snapshot(for configuration: Intent, in context: Context) async -> NitroWidgetEntry { NitroWidgetEntry(date: Date()) }
  func timeline(for configuration: Intent, in context: Context) async -> Timeline<NitroWidgetEntry> { Timeline(entries: [], policy: .never) }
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
    AppIntentConfiguration(kind: kind, intent: intent, provider: StubIntentProvider<Intent>()) { _ in EmptyView() }
      .configurationDisplayName(displayName)
      .description(description)
      .supportedFamilies(families)
  }
}

public enum NitroWidgetParameterOptions {
  public static func options(kind: String, parameter: String) -> [(value: String, title: String)] { [] }
}

public enum NitroWidgetActions {
  public typealias ButtonView = (_ kind: String, _ action: String, _ label: AnyView) -> AnyView
  public typealias ToggleView = (_ kind: String, _ action: String, _ isOn: Bool, _ label: AnyView) -> AnyView

  @MainActor
  public static func install(registerModules: @escaping () -> Void, button: @escaping ButtonView, toggle: @escaping ToggleView) {}

  @MainActor
  public static func perform(kind: String, action: String, value: Bool?) async throws {}
}
