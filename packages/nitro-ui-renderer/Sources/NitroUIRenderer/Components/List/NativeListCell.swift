internal import UIKit
internal import NitroLayout

final class NativeListCell: UICollectionViewCell {
  let container: HybridView
  var cellId: Double?
  var itemId: String?
  weak var collectionView: NativeListCollectionView?
  private var constrainedWidth: Double?
  private var constrainedHeight: Double?

  override init(frame: CGRect) {
    let contentHost = NativeListContentView()
    container = HybridView(view: contentHost)
    super.init(frame: frame)
    contentHost.cell = self
    contentView.addSubview(contentHost)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func setLayoutConstraints(width: Double?, height: Double?) {
    let node = container.layoutNode.ref
    var size = container.view.bounds.size
    if constrainedWidth != width {
      constrainedWidth = width
      let layoutWidth = width.map(Float.init) ?? .nan
      NLSetWidth(node, layoutWidth, NLPoint)
    }
    if constrainedHeight != height {
      constrainedHeight = height
      let layoutHeight = height.map(Float.init) ?? .nan
      NLSetHeight(node, layoutHeight, NLPoint)
    }
    if let width { size.width = width }
    if let height { size.height = height }
    let frame = CGRect(origin: .zero, size: size)
    if container.view.frame != frame {
      container.view.frame = frame
    }
  }

  override func preferredLayoutAttributesFitting(_ layoutAttributes: UICollectionViewLayoutAttributes) -> UICollectionViewLayoutAttributes {
    let attributes = layoutAttributes.copy() as! UICollectionViewLayoutAttributes
    var size = container.view.bounds.size
    if let collectionView, collectionView.isHorizontal {
      // Reserve a full-height slot so shorter content still occupies a separate column.
      size.height = collectionView.crossAxisSize
    }
    attributes.size = size
    return attributes
  }

  func contentSizeChanged(from previousSize: CGSize, to size: CGSize) {
    collectionView?.contentSizeChanged(in: self, from: previousSize, to: size)
  }
}
