import XCTest
import UIKit
import IOSurface
import Darwin

// Mirrors NitroUI's LabelView: a UILabel subclass that insets drawText.
final class TestLabel: UILabel {
  var contentInsets: UIEdgeInsets = .zero
  override func drawText(in rect: CGRect) { super.drawText(in: rect.inset(by: contentInsets)) }
}

func footprintMB() -> Double {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
  let kr = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
    }
  }
  return kr == KERN_SUCCESS ? Double(info.phys_footprint) / 1_048_576 : -1
}

func describeContents(_ layer: CALayer) -> String {
  guard let c = layer.contents else { return "contents=nil" }
  let cf = c as CFTypeRef
  if CFGetTypeID(cf) == IOSurfaceGetTypeID() {
    let s = unsafeBitCast(cf, to: IOSurfaceRef.self)
    return "IOSurface bytesPerElement=\(IOSurfaceGetBytesPerElement(s)) \(IOSurfaceGetWidth(s))x\(IOSurfaceGetHeight(s))px allocBytes=\(IOSurfaceGetAllocSize(s))"
  }
  return "contentsType=\(String(describing: type(of: c)))"
}

final class BgBenchTests: XCTestCase {
  // Mirrors setBackgroundColor on base ("view") vs head ("layer").
  func apply(_ label: TestLabel, _ color: UIColor) {
    if BenchMode.mode == "layer" { label.layer.backgroundColor = color.cgColor } else { label.backgroundColor = color }
  }

  func makeRound(count: Int, host: UIView) -> (Double, [TestLabel]) {
    let before = footprintMB()
    var labels: [TestLabel] = []
    let color = UIColor(red: 0.2, green: 0.4, blue: 1.0, alpha: 0.5)
    for i in 0..<count {
      let l = TestLabel(frame: CGRect(x: 0, y: 0, width: 390, height: 200))
      l.numberOfLines = 0
      l.font = .systemFont(ofSize: 17)
      l.textColor = .black
      l.text = "Hello world, translucent background label \(i)"
      apply(l, color)
      l.layer.contentsScale = 3
      host.addSubview(l)
      l.layer.setNeedsDisplay()
      l.layer.displayIfNeeded()
      labels.append(l)
    }
    return (footprintMB() - before, labels)
  }

  func testTranslucentBackgroundBackingStore() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
    window.isHidden = false
    let host = UIView(frame: window.bounds)
    window.addSubview(host)
    let count = 150
    let rounds = 10
    var deltas: [Double] = []
    for r in 0...rounds {
      autoreleasepool {
        let (delta, labels) = makeRound(count: count, host: host)
        if r == 0 {
          print("BGBENCH mode=\(BenchMode.mode) sample: \(describeContents(labels[0].layer)) contentsFormat=\(labels[0].layer.contentsFormat.rawValue) labelBackgroundColorNil=\(labels[0].backgroundColor == nil)")
          print("BGBENCH warmup delta=\(String(format: "%.2f", delta)) MB")
        } else {
          deltas.append(delta)
          print("BGBENCH round=\(r) labels=\(count) footprintDelta=\(String(format: "%.2f", delta)) MB")
        }
        labels.forEach { $0.removeFromSuperview() }
      }
    }
    let sorted = deltas.sorted()
    let median = (sorted[sorted.count / 2 - 1] + sorted[sorted.count / 2]) / 2
    print("BGBENCH mode=\(BenchMode.mode) samples=\(deltas.count) labelsPerSample=\(count) labelSize=390x200pt@3x medianFootprintDelta=\(String(format: "%.2f", median)) MB perLabel=\(String(format: "%.3f", median / Double(count))) MB min=\(String(format: "%.2f", sorted.first!)) max=\(String(format: "%.2f", sorted.last!))")
  }
}
