internal import Foundation
internal import NitroModules
internal import UIKit

// Reports the system keyboard guide's frame in the controller's local coordinate space.
// UIKit moves the guide to its final frame once per keyboard transition and animates it there with a spring.
// That spring says where the keyboard is at every moment of the transition, so the layout that answers a keyboard
// change is animated along the keyboard's path once instead of being recomputed on every frame.
final class KeyboardInsets: NSObject {
  private weak var root: UIView?
  // Constrained to the guide. It makes the controller's view lay out when the guide moves, and carries the
  // animation UIKit gives the guide.
  private let marker = UIView()
  private var insetListeners: [UUID: (Double) -> Void] = [:]
  private var heightListeners: [UUID: (Double, Double) -> Void] = [:]
  private var lastInset = 0.0
  private var lastHeight = 0.0
  /// When the keyboard's path was last read, and how long the transaction of that turn then took to start.
  private var pathReadAt: CFTimeInterval = 0
  private var commitDelay: CFTimeInterval = 0

  /// The keyboard's top edge in the root view's coordinates, at a time counted from the start of a transition.
  private struct Path {
    let duration: CFTimeInterval
    let top: (CFTimeInterval) -> CGFloat
  }

  /// One of the springs UIKit runs on the guide.
  private struct Spring {
    /// How far the guide was from its resting place when the spring started.
    let offset: CGFloat
    var start: CFTimeInterval
    let duration: CFTimeInterval
    /// How much of `offset` is left at a time counted from `start`, from 1 to 0.
    let remaining: (CFTimeInterval) -> CGFloat
  }

  init(root: UIView) {
    self.root = root
    super.init()
  }

  private var isObserved: Bool {
    return !insetListeners.isEmpty || !heightListeners.isEmpty
  }

  var inset: Double {
    return isObserved ? lastInset : measure().inset
  }

  var height: Double {
    return isObserved ? lastHeight : measure().height
  }

  private func measure() -> (inset: Double, height: Double) {
    guard let root, root.window != nil else { return (0, 0) }
    let frame = root.keyboardLayoutGuide.layoutFrame
    guard frame.width > 0 else { return (0, 0) }
    let inset = max(0, root.bounds.maxY - root.safeAreaInsets.bottom - frame.minY)
    // While the keyboard is away the guide rests on the safe area.
    let height = inset > 0 ? root.bounds.maxY - frame.minY : 0
    return (inset, height)
  }

  func addInsetListener(_ listener: @escaping (Double) -> Void) -> ListenerSubscription {
    observe()
    let id = UUID()
    insetListeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in
      self?.insetListeners.removeValue(forKey: id)
      self?.stopObservingIfUnused()
    })
  }

  func addHeightListener(_ listener: @escaping (Double, Double) -> Void) -> ListenerSubscription {
    observe()
    let id = UUID()
    heightListeners[id] = listener
    return ListenerSubscription(remove: .native { [weak self] in
      self?.heightListeners.removeValue(forKey: id)
      self?.stopObservingIfUnused()
    })
  }

  private func observe() {
    guard !isObserved, let root else { return }
    marker.isUserInteractionEnabled = false
    marker.isAccessibilityElement = false
    marker.translatesAutoresizingMaskIntoConstraints = false
    root.addSubview(marker)
    NSLayoutConstraint.activate([
      marker.leadingAnchor.constraint(equalTo: root.leadingAnchor),
      marker.topAnchor.constraint(equalTo: root.keyboardLayoutGuide.topAnchor),
      marker.widthAnchor.constraint(equalToConstant: 0),
      marker.heightAnchor.constraint(equalToConstant: 0),
    ])
    root.layoutIfNeeded()
    (lastInset, lastHeight) = measure()
  }

  private func stopObservingIfUnused() {
    if !isObserved {
      marker.removeFromSuperview()
    }
  }

  /// Called after the controller's view lays out.
  func emit() {
    guard isObserved else { return }
    let next = measure()
    guard next.inset != lastInset || next.height != lastHeight else { return }
    let insetChanged = next.inset != lastInset
    lastInset = next.inset
    lastHeight = next.height
    let path = readPath(insetEnd: next.inset)
    let heights = Array(heightListeners.values)
    if let path, let root, !heights.isEmpty {
      // Each round lays out for one keyframe, and the frames it leaves become that keyframe's values.
      let bottom = root.bounds.maxY
      KeyboardTransition.record { time in
        let height = time < path.duration ? max(0, bottom - path.top(time)) : next.height
        for listener in heights { listener(height, next.height) }
      }
    } else {
      for listener in heights { listener(next.height, next.height) }
    }
    guard insetChanged else { return }
    let insets = Array(insetListeners.values)
    for listener in insets { listener(next.inset) }
  }

  /// Reads the keyboard's path from the animations UIKit gave the guide, and opens a transition along it.
  /// Returns nil when UIKit does not animate the change.
  private func readPath(insetEnd: Double) -> Path? {
    guard let root, let window = root.window else { return nil }
    let layer = marker.layer
    let keys = layer.animationKeys() ?? []
    guard UIView.areAnimationsEnabled, UIView.inheritedAnimationDuration > 0, !keys.isEmpty else {
      KeyboardTransition.snap()
      return nil
    }
    // UIKit animates the guide additively and stacks a new spring on those that still run.
    // Each one holds how far its start is from its end and lets that distance fade out.
    var springs: [Spring] = []
    for key in keys {
      guard let animation = layer.animation(forKey: key) as? CASpringAnimation, animation.isAdditive,
            let offset = (animation.fromValue as? NSValue)?.cgPointValue else {
        KeyboardTransition.snap()
        return nil
      }
      let remaining = KeyboardTransition.remainingDistance(of: animation)
      let spring = Spring(offset: offset.y, start: animation.beginTime, duration: animation.duration, remaining: remaining)
      springs.append(spring)
    }
    // A spring that is not committed yet has no begin time: it starts with this turn's transaction.
    // Springs that already run keep running until then, for about as long as the last one took to start.
    let now = layer.convertTime(CACurrentMediaTime(), from: nil)
    let lastStart = springs.map { $0.start }.max() ?? 0
    if lastStart > pathReadAt, lastStart - pathReadAt < 0.1 {
      commitDelay = lastStart - pathReadAt
    }
    pathReadAt = now
    let origin = now + commitDelay
    for index in springs.indices where springs[index].start == 0 {
      springs[index].start = origin
    }
    springs.sort { $0.start < $1.start }

    let safeLine = root.bounds.maxY - root.safeAreaInsets.bottom
    let screenBottom = root.convert(CGPoint(x: 0, y: window.bounds.maxY), from: window).y
    let guideEnd = root.keyboardLayoutGuide.layoutFrame.minY
    // The guide never goes below the safe area: while the keyboard is away it rests there, and the keyboard's own
    // edge is at the screen's. Between that rest and the place where the keyboard is shown the two move in step.
    var rests = [guideEnd]
    for spring in springs.reversed() {
      rests.append((rests.last ?? guideEnd) + spring.offset)
    }
    let shownTop = rests.first { abs($0 - safeLine) >= 0.5 }
    let hides = rests.contains { abs($0 - safeLine) < 0.5 }
    let stretch = hides ? shownTop.map { (screenBottom - $0) / (safeLine - $0) } ?? 1 : 1
    let top: (CFTimeInterval) -> CGFloat = { time in
      var guide = guideEnd
      for spring in springs {
        let elapsed = origin + time - spring.start
        if elapsed < spring.duration {
          guide += spring.offset * spring.remaining(elapsed)
        }
      }
      guard let shownTop else { return guide }
      return shownTop + (guide - shownTop) * stretch
    }
    let duration = springs.map { $0.start + $0.duration - origin }.max() ?? 0
    // Content stays put until the keyboard's edge crosses the safe line, then moves with it.
    let insetStart = max(0, safeLine - top(0))
    let insetChange = insetEnd - insetStart
    KeyboardTransition.begin(duration: duration) { time in
      abs(insetChange) > 0.01 ? (max(0, safeLine - top(time)) - insetStart) / insetChange : 1
    }
    return duration > 0 ? Path(duration: duration, top: top) : nil
  }
}
