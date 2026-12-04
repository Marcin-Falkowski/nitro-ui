internal import Foundation
internal import UIKit

/// The keyboard's motion during one transition, sampled when the transition starts.
/// Frames applied before the run loop turn ends follow it through keyframe animations that the render server runs,
/// so they stay with the keyboard without further work on the main thread.
final class KeyboardTransition {
  private static var current: KeyboardTransition?
  /// Until when views may still carry animations of the last transition.
  private static var followingUntil: CFTimeInterval = 0
  private static let positionKey = "NitroUIKeyboardPosition"
  private static let sizeKey = "NitroUIKeyboardSize"
  private static let keyframesPerSecond = 120.0

  private let duration: CFTimeInterval
  private let keyTimes: [NSNumber]
  /// The share of the inset change that is in effect at each keyframe.
  /// Empty when the keyboard moved without an animation.
  private let insetShares: [CGFloat]
  /// The keyframe whose layout is being recorded, while JavaScript lays out for each step of the keyboard's path.
  private var recordingIndex: Int?
  /// Frames that JavaScript's own layout gave a view at each keyframe.
  private var recordings: [ObjectIdentifier: Recording] = [:]

  private final class Recording {
    weak var view: UIView?
    let startPosition: CGPoint
    let startSize: CGSize
    var positions: [Int: CGPoint] = [:]
    var sizes: [Int: CGSize] = [:]

    init(view: UIView, startPosition: CGPoint, startSize: CGSize) {
      self.view = view
      self.startPosition = startPosition
      self.startSize = startSize
    }
  }

  private init(duration: CFTimeInterval, keyTimes: [NSNumber], insetShares: [CGFloat]) {
    self.duration = duration
    self.keyTimes = keyTimes
    self.insetShares = insetShares
  }

  /// Opens a transition for the layout applied in this run loop turn.
  /// - Parameters:
  ///   - duration: How long the keyboard still moves.
  ///   - insetShare: The share of the inset change that is in effect at a time counted from the start, from 0 to 1.
  static func begin(duration: CFTimeInterval, insetShare: (CFTimeInterval) -> CGFloat) {
    guard duration > 0 else {
      snap()
      return
    }
    let count = max(2, Int((duration * keyframesPerSecond).rounded(.up)) + 1)
    var keyTimes: [NSNumber] = []
    var insetShares: [CGFloat] = []
    for index in 0..<count {
      let fraction = Double(index) / Double(count - 1)
      keyTimes.append(NSNumber(value: fraction))
      // The last keyframe is the resting place itself, which a spring only approaches.
      insetShares.append(index == count - 1 ? 1 : insetShare(fraction * duration))
    }
    open(KeyboardTransition(duration: duration, keyTimes: keyTimes, insetShares: insetShares))
    followingUntil = max(followingUntil, CACurrentMediaTime() + duration)
  }

  /// The keyboard moved without an animation: views that still follow an earlier transition stop where layout
  /// puts them.
  static func snap() {
    open(KeyboardTransition(duration: 0, keyTimes: [], insetShares: []))
  }

  private static func open(_ transition: KeyboardTransition) {
    current = transition
    // Layout that answers the keyboard is applied before this turn ends, also when React commits it late.
    DispatchQueue.main.async {
      if current === transition { current = nil }
    }
  }

  /// Calls `layout` once per keyframe with the time of that keyframe, counted from the start of the transition.
  /// Frames that are set meanwhile become that keyframe's values instead of being shown, so JavaScript can decide
  /// where a view is at each point of the keyboard's path.
  static func record(_ layout: (CFTimeInterval) -> Void) {
    guard let transition = current, !transition.keyTimes.isEmpty else { return }
    for (index, keyTime) in transition.keyTimes.enumerated() {
      transition.recordingIndex = index
      layout(keyTime.doubleValue * transition.duration)
    }
    transition.recordingIndex = nil
    for recording in transition.recordings.values {
      guard let view = recording.view, view.window != nil, recording.startSize != .zero else { continue }
      // A keyframe that did not move the view keeps the frame of the keyframe before it.
      var position = recording.startPosition
      var size = recording.startSize
      var positions: [CGPoint] = []
      var sizes: [CGSize] = []
      for index in transition.keyTimes.indices {
        position = recording.positions[index] ?? position
        size = recording.sizes[index] ?? size
        positions.append(position)
        sizes.append(size)
      }
      transition.animate(view.layer, positions: positions, sizes: sizes)
    }
  }

  /// How much of the way is left at a given time, from 1 to 0.
  static func remainingDistance(of spring: CASpringAnimation) -> (CFTimeInterval) -> CGFloat {
    let frequency = sqrt(spring.stiffness / spring.mass)
    let dampingRatio = spring.damping / (2 * sqrt(spring.stiffness * spring.mass))
    let velocity = spring.initialVelocity
    if dampingRatio < 1 {
      let damped = frequency * sqrt(1 - dampingRatio * dampingRatio)
      let decayRate = dampingRatio * frequency
      return { time in
        exp(-decayRate * time) * (cos(damped * time) + (decayRate - velocity) / damped * sin(damped * time))
      }
    }
    // Core Animation runs an overdamped spring as a critically damped one. Recordings of the keyboard confirm it.
    return { time in
      exp(-frequency * time) * (1 + (frequency - velocity) * time)
    }
  }

  /// Applies a layout frame to `view`, animated with the keyboard while a transition is open.
  static func apply(to view: UIView, _ setFrame: () throws -> Void) throws {
    let layer = view.layer
    let isFollowing = CACurrentMediaTime() < followingUntil
      && (layer.animation(forKey: positionKey) != nil || layer.animation(forKey: sizeKey) != nil)
    let position = layer.position
    let size = layer.bounds.size
    guard let transition = current, !transition.keyTimes.isEmpty else {
      try setFrame()
      // Layout moved the view for another reason, or the keyboard moved without an animation:
      // the path the view was on no longer leads to its frame.
      if isFollowing, current != nil || layer.position != position || layer.bounds.size != size {
        layer.removeAnimation(forKey: positionKey)
        layer.removeAnimation(forKey: sizeKey)
      }
      return
    }
    // A view that still follows an earlier transition starts from where it is on screen.
    let shown = isFollowing ? layer.presentation() : nil
    let startPosition = shown?.position ?? position
    let startSize = shown?.bounds.size ?? size
    var failure: (any Error)?
    // UIKit would otherwise add its own animation when this runs inside the keyboard's animation.
    UIView.performWithoutAnimation {
      do {
        try setFrame()
      } catch {
        failure = error
      }
    }
    if let failure { throw failure }
    let identifier = ObjectIdentifier(view)
    if let index = transition.recordingIndex {
      let recording = transition.recordings[identifier]
        ?? Recording(view: view, startPosition: startPosition, startSize: startSize)
      transition.recordings[identifier] = recording
      recording.positions[index] = layer.position
      recording.sizes[index] = layer.bounds.size
      return
    }
    // The final layout agrees with the path JavaScript recorded for this view.
    if transition.recordings[identifier] != nil, layer.position == position, layer.bounds.size == size { return }
    // A view that gets its first frame has nowhere to come from.
    guard view.window != nil, startSize != .zero else { return }
    let endPosition = layer.position
    let endSize = layer.bounds.size
    let positions = transition.insetShares.map { share in
      CGPoint(x: startPosition.x + (endPosition.x - startPosition.x) * share,
              y: startPosition.y + (endPosition.y - startPosition.y) * share)
    }
    let sizes = transition.insetShares.map { share in
      CGSize(width: startSize.width + (endSize.width - startSize.width) * share,
             height: startSize.height + (endSize.height - startSize.height) * share)
    }
    transition.animate(layer, positions: positions, sizes: sizes)
  }

  /// Moves a layer through one frame per keyframe. Its model already holds the last of them.
  private func animate(_ layer: CALayer, positions: [CGPoint], sizes: [CGSize]) {
    layer.removeAnimation(forKey: Self.positionKey)
    layer.removeAnimation(forKey: Self.sizeKey)
    if positions.contains(where: { $0 != layer.position }) {
      let values = positions.map { NSValue(cgPoint: $0) }
      layer.add(keyframes(keyPath: "position", values: values), forKey: Self.positionKey)
    }
    if sizes.contains(where: { $0 != layer.bounds.size }) {
      let values = sizes.map { NSValue(cgSize: $0) }
      layer.add(keyframes(keyPath: "bounds.size", values: values), forKey: Self.sizeKey)
    }
  }

  private func keyframes(keyPath: String, values: [NSValue]) -> CAKeyframeAnimation {
    let animation = CAKeyframeAnimation(keyPath: keyPath)
    animation.values = values
    animation.keyTimes = keyTimes
    animation.duration = duration
    animation.calculationMode = .linear
    return animation
  }
}
