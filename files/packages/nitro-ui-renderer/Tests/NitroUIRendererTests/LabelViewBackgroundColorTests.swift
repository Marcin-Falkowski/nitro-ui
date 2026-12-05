import XCTest
@testable import NitroUIRenderer
import UIKit

final class LabelViewBackgroundColorTests: XCTestCase {
  func testBackgroundColorSetterKeepsUILabelClearAndFillsLayer() {
    let label = LabelView()
    let color = UIColor.systemBlue

    label.backgroundColor = color

    XCTAssertEqual(label.superclassBackgroundColorForTest, .clear)
    XCTAssertEqual(label.layer.backgroundColor, color.cgColor)
    XCTAssertEqual(label.backgroundColor, color)
  }

  func testBackgroundColorCanBeCleared() {
    let label = LabelView()
    label.backgroundColor = .systemRed

    label.backgroundColor = nil

    XCTAssertEqual(label.superclassBackgroundColorForTest, .clear)
    XCTAssertNil(label.layer.backgroundColor)
    XCTAssertNil(label.backgroundColor)
  }
}

private extension LabelView {
  var superclassBackgroundColorForTest: UIColor? {
    super.backgroundColor
  }
}
