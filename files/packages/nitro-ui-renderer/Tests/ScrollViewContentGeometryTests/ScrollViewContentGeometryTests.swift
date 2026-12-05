import XCTest
import UIKit
@testable import NitroUIRenderer

final class ScrollViewContentGeometryTests: XCTestCase {
  private final class ScrollParent: HybridScrollViewSpec {
    typealias AllowedChildrenType = any ScrollViewContent
    let view = UIScrollView()
    let layoutNode = LayoutNode()
    var parentReference: (any HybridViewSpec)?
    var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  }

  func testContentSizeIncludesPositiveOrigin() throws {
    let parent = ScrollParent()
    let content = HybridScrollViewContent()
    content.parentReference = parent

    try content.setFrame(frame: Frame(x: 0, y: 128, width: 280, height: 1280))

    XCTAssertEqual(parent.view.contentSize.width, 280)
    XCTAssertEqual(parent.view.contentSize.height, 1408)
    XCTAssertEqual(content.view.bounds.size.width, 280)
    XCTAssertEqual(content.view.bounds.size.height, 1280)
    XCTAssertEqual(content.view.center.y, 128 + 1280 / 2)
  }

  func testContentSizeIncludesPositiveHorizontalOrigin() throws {
    let parent = ScrollParent()
    let content = HybridScrollViewContent()
    content.parentReference = parent

    try content.setFrame(frame: Frame(x: 32, y: 0, width: 280, height: 1280))

    XCTAssertEqual(parent.view.contentSize.width, 312)
    XCTAssertEqual(parent.view.contentSize.height, 1280)
  }

  func testNegativeOriginClampsToZeroWithoutChangingBoundsOrCenter() throws {
    let parent = ScrollParent()
    let content = HybridScrollViewContent()
    content.parentReference = parent

    try content.setFrame(frame: Frame(x: -40, y: -20, width: 30, height: 10))

    XCTAssertEqual(parent.view.contentSize.width, 0)
    XCTAssertEqual(parent.view.contentSize.height, 0)
    XCTAssertEqual(content.view.bounds.size.width, 30)
    XCTAssertEqual(content.view.bounds.size.height, 10)
    XCTAssertEqual(content.view.center.x, -25)
    XCTAssertEqual(content.view.center.y, -15)
  }
}
