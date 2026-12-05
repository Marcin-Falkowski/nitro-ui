import Foundation
import QuartzCore

class ProbeKeyboardAnimation {
  let fromValue: Double
  let toValue: Double
  let speed: Double

  init(animation: any CAMediaTiming, fromValue: Double, toValue: Double) {
    self.fromValue = fromValue
    self.toValue = toValue
    self.speed = Double(animation.speed)
  }

  var isIncreasing: Bool { fromValue < toValue }
  func valueAt(time: Double) -> Double { fatalError("abstract") }

  func timingAt(value: Double) -> Double {
    var lowerBound = 0.0
    var upperBound = 1.0
    let tolerance = 0.00001
    var guess = 0.0
    while upperBound - lowerBound > tolerance {
      guess = (lowerBound + upperBound) / 2
      let current = valueAt(time: guess / speed)
      if (current < value && isIncreasing) || (current > value && !isIncreasing) {
        lowerBound = guess
      } else {
        upperBound = guess
      }
    }
    return guess / speed
  }
}

final class ProbeTimingAnimation: ProbeKeyboardAnimation {
  private let duration: Double
  private let p1: CGPoint
  private let p2: CGPoint

  init(animation: CABasicAnimation, fromValue: Double, toValue: Double) {
    var first: [Float] = [0, 0]
    var second: [Float] = [0, 0]
    animation.timingFunction?.getControlPoint(at: 1, values: &first)
    animation.timingFunction?.getControlPoint(at: 2, values: &second)
    p1 = CGPoint(x: CGFloat(first[0]), y: CGFloat(first[1]))
    p2 = CGPoint(x: CGFloat(second[0]), y: CGFloat(second[1]))
    duration = animation.duration
    super.init(animation: animation, fromValue: fromValue, toValue: toValue)
  }

  override func valueAt(time: Double) -> Double {
    guard duration > 0 else { return toValue }
    let fraction = min(time * speed / duration, 1)
    let t = findT(target: fraction) { $0.x }
    let progress = bezier(t: t) { $0.y }
    return fromValue + (toValue - fromValue) * progress
  }

  override func timingAt(value: Double) -> Double {
    guard toValue != fromValue else { return 0 }
    let progress = (value - fromValue) / (toValue - fromValue)
    let clamped = max(min(progress, 1), 0)
    let t = findT(target: clamped) { $0.y }
    let fraction = bezier(t: t) { $0.x }
    return fraction * duration / speed
  }

  private func bezier(t: CGFloat, component: (CGPoint) -> CGFloat) -> CGFloat {
    let u = 1 - t
    return 3 * u * u * t * component(p1) + 3 * u * t * t * component(p2) + t * t * t
  }

  private func bezierDerivative(t: CGFloat, component: (CGPoint) -> CGFloat) -> CGFloat {
    let u = 1 - t
    return (3 * u * u - 6 * t * u) * component(p1) + (6 * t * u - 3 * t * t) * component(p2) + 3 * t * t
  }

  private func findT(target: CGFloat, component: (CGPoint) -> CGFloat) -> CGFloat {
    let epsilon: CGFloat = 0.0001
    var t: CGFloat = 0.5
    for _ in 0..<100 {
      let error = bezier(t: t, component: component) - target
      if abs(error) < epsilon { break }
      let derivative = bezierDerivative(t: t, component: component)
      guard derivative != 0 else { break }
      t = max(0, min(t - error / derivative, 1))
    }
    return t
  }
}

func assertNear(_ actual: Double, _ expected: Double, tolerance: Double, _ label: String) {
  if abs(actual - expected) > tolerance {
    fputs("FAIL: \(label) expected \(expected), got \(actual)\n", stderr)
    exit(1)
  }
  print("PASS: \(label) = \(actual)")
}

let animation = CABasicAnimation(keyPath: "position.y")
animation.duration = 1.0
let model = ProbeTimingAnimation(animation: animation, fromValue: 0, toValue: 100)

let quarter = model.valueAt(time: 0.25)
let half = model.valueAt(time: 0.5)
let threeQuarters = model.valueAt(time: 0.75)
print("quarter=\(quarter) half=\(half) threeQuarters=\(threeQuarters)")
assertNear(quarter, 25, tolerance: 1.0, "linear quarter progress")
assertNear(half, 50, tolerance: 1.0, "linear half progress")
assertNear(threeQuarters, 75, tolerance: 1.0, "linear three-quarter progress")

let midpointTime = model.timingAt(value: 50)
assertNear(midpointTime, 0.5, tolerance: 0.02, "inverse timing at midpoint")
