import XCTest
@testable import NitroGlass

final class LiquidGlassCornerRadiusTests: XCTestCase {
  func testClampsOversizedRadiusImmediatelyAndOnResize() {
    let view = LiquidGlassEffectView(effect: nil)
    view.frame = CGRect(x: 0, y: 0, width: 120, height: 56)
    view.layoutIfNeeded()

    view.requestedCornerRadius = 100
    XCTAssertEqual(view.layer.cornerRadius, 28, accuracy: 0.001)
    XCTAssertEqual(view.requestedCornerRadius, 100, accuracy: 0.001)

    view.frame = CGRect(x: 0, y: 0, width: 120, height: 120)
    view.layoutIfNeeded()
    XCTAssertEqual(view.layer.cornerRadius, 60, accuracy: 0.001)

    view.frame = CGRect(x: 0, y: 0, width: 120, height: 56)
    view.layoutIfNeeded()
    XCTAssertEqual(view.layer.cornerRadius, 28, accuracy: 0.001)
  }

  func testKeepsSmallerRadiusUnchangedAcrossResize() {
    let view = LiquidGlassEffectView(effect: nil)
    view.frame = CGRect(x: 0, y: 0, width: 120, height: 120)
    view.requestedCornerRadius = 28
    view.layoutIfNeeded()

    XCTAssertEqual(view.layer.cornerRadius, 28, accuracy: 0.001)

    view.frame = CGRect(x: 0, y: 0, width: 120, height: 56)
    view.layoutIfNeeded()
    XCTAssertEqual(view.layer.cornerRadius, 28, accuracy: 0.001)
  }

  func testHybridViewStoresRequestedRadiusNotClampedRadius() throws {
    let hybrid = try HybridNativeLiquidGlassView()
    hybrid.view.frame = CGRect(x: 0, y: 0, width: 120, height: 56)
    hybrid.view.layoutIfNeeded()

    hybrid.cornerRadius = 999

    XCTAssertEqual(hybrid.cornerRadius, 999, accuracy: 0.001)
    XCTAssertEqual(hybrid.view.requestedCornerRadius, 999, accuracy: 0.001)
    XCTAssertEqual(hybrid.view.layer.cornerRadius, 28, accuracy: 0.001)
  }
}
