import XCTest
import UIKit
@testable import Fitter

final class FitterTests: XCTestCase {
  // Left half opaque red, right half fully transparent.
  func makeImage(_ size: CGSize, scale: CGFloat = 1) -> UIImage {
    let format = UIGraphicsImageRendererFormat()
    format.scale = scale
    format.opaque = false
    return UIGraphicsImageRenderer(size: size, format: format).image { ctx in
      UIColor.red.setFill()
      ctx.fill(CGRect(x: 0, y: 0, width: size.width / 2, height: size.height))
    }
  }

  func alpha(of image: UIImage, xFraction: CGFloat) -> UInt8 {
    let cg = image.cgImage!
    let w = cg.width, h = cg.height
    var data = [UInt8](repeating: 0, count: w * h * 4)
    let ctx = CGContext(data: &data, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                        space: CGColorSpaceCreateDeviceRGB(),
                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
    let x = min(w - 1, Int(CGFloat(w) * xFraction)), y = h / 2
    return data[(y * w + x) * 4 + 3]
  }

  func testLargeWideOriginalScaledAndModeKept() {
    let src = makeImage(CGSize(width: 100, height: 50)).withRenderingMode(.alwaysOriginal)
    let out = Fitter.fittedTabBarIcon(src)!
    print("FITTER wide out size=\(out.size) scale=\(out.scale) mode=\(out.renderingMode.rawValue)")
    XCTAssertEqual(out.size.width, 25, accuracy: 0.01)
    XCTAssertEqual(out.size.height, 12.5, accuracy: 0.01)
    XCTAssertEqual(out.renderingMode, .alwaysOriginal)
  }

  func testLargeTallTemplateScaledAndModeKept() {
    let src = makeImage(CGSize(width: 30, height: 200)).withRenderingMode(.alwaysTemplate)
    let out = Fitter.fittedTabBarIcon(src)!
    print("FITTER tall out size=\(out.size) mode=\(out.renderingMode.rawValue)")
    XCTAssertEqual(out.size.width, 3.75, accuracy: 0.01)
    XCTAssertEqual(out.size.height, 25, accuracy: 0.01)
    XCTAssertEqual(out.renderingMode, .alwaysTemplate)
  }

  func testAutomaticModeKept() {
    let src = makeImage(CGSize(width: 60, height: 60))
    let out = Fitter.fittedTabBarIcon(src)!
    XCTAssertEqual(out.renderingMode, .automatic)
    XCTAssertEqual(out.size.width, 25, accuracy: 0.01)
  }

  func testHighScaleSourceUsesPointSize() {
    // 300x150 px at @3x = 100x50 pt
    let src = makeImage(CGSize(width: 100, height: 50), scale: 3)
    let out = Fitter.fittedTabBarIcon(src)!
    print("FITTER @3x src=\(src.size)@\(src.scale) out=\(out.size)@\(out.scale)")
    XCTAssertEqual(out.size.width, 25, accuracy: 0.01)
    XCTAssertEqual(out.size.height, 12.5, accuracy: 0.01)
    XCTAssertGreaterThan(out.scale, 1, "resized icon should be rendered at screen scale, not @1x")
  }

  func testSmallReturnedUnchanged() {
    let src = makeImage(CGSize(width: 20, height: 20)).withRenderingMode(.alwaysOriginal)
    let out = Fitter.fittedTabBarIcon(src)
    XCTAssertTrue(out === src)
  }

  func testExactly25ReturnedUnchanged() {
    let src = makeImage(CGSize(width: 25, height: 10))
    XCTAssertTrue(Fitter.fittedTabBarIcon(src) === src)
  }

  func testSymbolReturnedUnchanged() {
    let src = UIImage(systemName: "house", withConfiguration: UIImage.SymbolConfiguration(pointSize: 200))!
    print("FITTER symbol size=\(src.size)")
    XCTAssertTrue(Fitter.fittedTabBarIcon(src) === src)
  }

  func testNilAndZero() {
    XCTAssertNil(Fitter.fittedTabBarIcon(nil))
    let empty = UIImage()
    XCTAssertTrue(Fitter.fittedTabBarIcon(empty) === empty)
  }

  func testTransparencyPreserved() {
    let src = makeImage(CGSize(width: 100, height: 100)).withRenderingMode(.alwaysOriginal)
    let out = Fitter.fittedTabBarIcon(src)!
    let left = alpha(of: out, xFraction: 0.2), right = alpha(of: out, xFraction: 0.8)
    print("FITTER alpha left=\(left) right=\(right)")
    XCTAssertGreaterThan(left, 200)
    XCTAssertLessThan(right, 10)
  }
}
