import XCTest
@testable import NitroUINavigation
import UIKit

final class NavigationSharedElementViewTests: XCTestCase {
  func testFindElementReturnsOnlyChild() {
    let root = UIView(frame: CGRect(x: 0, y: 0, width: 200, height: 200))
    let marker = NavigationSharedElementView(frame: root.bounds)
    marker.sharedElementId = "hero"

    let child = UIView(frame: CGRect(x: 10, y: 10, width: 50, height: 50))
    marker.addSubview(child)
    root.addSubview(marker)

    let found = NavigationSharedElementView.findElement(in: root, id: "hero")

    XCTAssertTrue(found === child)
  }

  func testFindElementReturnsFirstSubviewWhenMarkerHasExtraSubview() {
    let root = UIView(frame: CGRect(x: 0, y: 0, width: 200, height: 200))
    let marker = NavigationSharedElementView(frame: root.bounds)
    marker.sharedElementId = "hero"

    let sharedChild = UIView(frame: CGRect(x: 10, y: 10, width: 50, height: 50))
    let reparentingView = UIView(frame: CGRect(x: 0, y: 0, width: 1, height: 1))
    marker.addSubview(sharedChild)
    marker.addSubview(reparentingView)
    root.addSubview(marker)

    let found = NavigationSharedElementView.findElement(in: root, id: "hero")

    XCTAssertTrue(found === sharedChild)
  }

  func testFindElementReturnsNilWhenFirstSubviewIsHiddenEvenIfLaterSubviewIsVisible() {
    let root = UIView(frame: CGRect(x: 0, y: 0, width: 200, height: 200))
    let marker = NavigationSharedElementView(frame: root.bounds)
    marker.sharedElementId = "hero"

    let hiddenFirstChild = UIView(frame: CGRect(x: 10, y: 10, width: 50, height: 50))
    hiddenFirstChild.isHidden = true
    let visibleSecondChild = UIView(frame: CGRect(x: 20, y: 20, width: 40, height: 40))
    marker.addSubview(hiddenFirstChild)
    marker.addSubview(visibleSecondChild)
    root.addSubview(marker)

    let found = NavigationSharedElementView.findElement(in: root, id: "hero")

    XCTAssertNil(found)
  }

  func testFindElementReturnsFirstChildWhenMarkerHasMultipleRealChildren() {
    let root = UIView(frame: CGRect(x: 0, y: 0, width: 200, height: 200))
    let marker = NavigationSharedElementView(frame: root.bounds)
    marker.sharedElementId = "hero"

    let firstChild = UIView(frame: CGRect(x: 10, y: 10, width: 50, height: 50))
    let secondChild = UIView(frame: CGRect(x: 20, y: 20, width: 40, height: 40))
    marker.addSubview(firstChild)
    marker.addSubview(secondChild)
    root.addSubview(marker)

    let found = NavigationSharedElementView.findElement(in: root, id: "hero")

    XCTAssertTrue(found === firstChild)
  }
}
