import XCTest
import UIKit
import Darwin

private func footprint() -> UInt64 {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
  let kr = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count)
    }
  }
  return kr == KERN_SUCCESS ? info.phys_footprint : 0
}

private func color(_ rgba: UInt32) -> UIColor {
  UIColor(red: CGFloat((rgba >> 24) & 0xff) / 255, green: CGFloat((rgba >> 16) & 0xff) / 255,
          blue: CGFloat((rgba >> 8) & 0xff) / 255, alpha: CGFloat(rgba & 0xff) / 255)
}

enum Mode: String, CaseIterable {
  case baseTranslucent = "base  label.backgroundColor translucent 0x2454bf66"
  case headTranslucent = "head  layer.backgroundColor translucent 0x2454bf66"
  case baseOpaque = "base  label.backgroundColor opaque 0x2454bfff"
  case headOpaque = "head  layer.backgroundColor opaque 0x2454bfff"
}

final class LabelBenchTests: XCTestCase {
  let count = 60
  let size = CGSize(width: 400, height: 300)
  let scale: CGFloat = 3

  @MainActor
  func runOnce(_ mode: Mode, describe: Bool = false) -> Double {
    var delta: Double = 0
    autoreleasepool {
      let before = footprint()
      var labels: [UILabel] = []
      for i in 0..<count {
        let label = UILabel(frame: CGRect(origin: .zero, size: size))
        label.numberOfLines = 0
        label.text = "Text \(i) The quick brown fox jumps over the lazy dog. " + String(repeating: "Lorem ipsum dolor sit amet. ", count: 10)
        label.layer.contentsScale = scale
        switch mode {
        case .baseTranslucent: label.backgroundColor = color(0x2454bf66)
        case .headTranslucent: label.layer.backgroundColor = color(0x2454bf66).cgColor
        case .baseOpaque: label.backgroundColor = color(0x2454bfff)
        case .headOpaque: label.layer.backgroundColor = color(0x2454bfff).cgColor
        }
        label.layer.setNeedsDisplay()
        label.layer.displayIfNeeded()
        if describe && i == 0 {
          print("BENCH contents[\(mode.rawValue)]: \(String(describing: label.layer.contents))")
        }
        labels.append(label)
      }
      let after = footprint()
      delta = Double(Int64(after) - Int64(before)) / 1_048_576
      labels.removeAll()
    }
    return delta
  }

  @MainActor
  func testBackingStoreFootprint() {
    let px = Int(size.width * scale) * Int(size.height * scale)
    print("BENCH labels per sample=\(count), bitmap \(Int(size.width*scale))x\(Int(size.height*scale)) px (1 B/px = \(String(format: "%.2f", Double(px)/1_048_576)) MiB, 4 B/px = \(String(format: "%.2f", Double(px*4)/1_048_576)) MiB per label)")
    for mode in Mode.allCases { _ = runOnce(mode, describe: true) } // warmup
    var samples: [Mode: [Double]] = [:]
    let rounds = 7
    for _ in 0..<rounds {
      for mode in Mode.allCases { samples[mode, default: []].append(runOnce(mode)) }
    }
    for mode in Mode.allCases {
      let s = samples[mode]!.sorted()
      let median = s[s.count / 2]
      print("BENCH \(mode.rawValue): n=\(s.count) median footprint delta=\(String(format: "%.1f", median)) MiB (\(String(format: "%.2f", median / Double(count))) MiB/label) samples=\(s.map { String(format: "%.1f", $0) })")
    }
    print("BENCH device=\(UIDevice.current.model) iOS \(UIDevice.current.systemVersion) screenScale=\(UIScreen.main.scale)")
  }
}
