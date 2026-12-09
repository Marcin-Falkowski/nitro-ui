import Foundation
internal import NitroModules

/// Holds a view tree that JavaScript described. ``SwiftUITreeView`` draws it.
final class HybridSwiftUITree: HybridSwiftUITreeSpec {
  let nodes: [SwiftUINode]
  let root: Double

  init(nodes: [SwiftUINode], root: Double) throws {
    #if NITRO_DEBUG
    // `flattenTree` appends children before their parent. Other orders point at a bug there.
    for (index, node) in nodes.enumerated() {
      let children: [Double]
      switch node {
      case .first(let stack): children = stack.children
      case .sixth(let control): children = control.children
      default: continue
      }
      for child in children {
        assert(child >= 0 && Int(child) < index, "SwiftUI node \(index) refers to child \(child), which is not before it")
      }
    }
    assert(nodes.indices.contains(Int(root)), "The SwiftUI tree's root \(root) is not one of its \(nodes.count) nodes")
    #endif
    self.nodes = nodes
    self.root = root
    try super.init()
  }
}
