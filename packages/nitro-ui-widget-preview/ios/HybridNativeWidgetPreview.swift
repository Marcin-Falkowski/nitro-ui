internal import NitroModules
internal import NitroUIRenderer
internal import NitroUISwiftUI
internal import SwiftUI
internal import UIKit

/// Hosts a widget's SwiftUI tree in the app. Controls draw their labels only, since their actions
/// belong to the widget extension.
final class HybridNativeWidgetPreview: HybridNativeWidgetPreviewSpec {
  typealias AllowedChildrenType = Never

  let view = UIView()
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  private let host = UIHostingController(rootView: AnyView(EmptyView()))

  override init() throws {
    try super.init()
    view.clipsToBounds = true
    view.layer.cornerCurve = .continuous
    host.view.backgroundColor = .clear
    host.view.frame = view.bounds
    host.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    view.addSubview(host.view)
  }

  var tree: (any HybridSwiftUITreeSpec)? {
    didSet { update() }
  }

  var widgetBackground: String? {
    didSet { update() }
  }

  var redacted = false {
    didSet { update() }
  }

  var continuousCornerRadius: Double = 0 {
    didSet { view.layer.cornerRadius = CGFloat(continuousCornerRadius) }
  }

  private func update() {
    let background = widgetBackground.map { Color(nitroColor: $0) } ?? Color(uiColor: .systemBackground)
    guard let tree else {
      host.rootView = AnyView(background)
      return
    }
    // WidgetKit insets content by the system margins, which are 16 points on most devices.
    host.rootView = AnyView(
      SwiftUITreeView(tree: tree)
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .redacted(reason: redacted ? .placeholder : [])
        .background(background)
    )
  }
}
