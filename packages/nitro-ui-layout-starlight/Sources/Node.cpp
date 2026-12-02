#include "Node.hpp"
#include <cassert>
#include <cmath>

namespace {

const sl::LayoutConfigs& layoutConfig() {
  static const sl::LayoutConfigs config = [] {
    sl::LayoutConfigs result;
    lynx::base::Version version(4, 1);
    result.SetQuirksMode(version);
    result.SetTargetSDKVersion("4.1");
    return result;
  }();
  return config;
}

const sl::LayoutComputedStyle& defaultStyle() {
  static const sl::LayoutComputedStyle style = [] {
    sl::LayoutComputedStyle result(1.f);
    result.SetFlexDirection(sl::FlexDirectionType::kColumn);
    result.SetFlexShrink(0);
    result.SetAlignContent(sl::AlignContentType::kFlexStart);
    return result;
  }();
  return style;
}

static_assert(static_cast<int>(NLMeasureUndefined) == SLMeasureModeIndefinite);
static_assert(static_cast<int>(NLMeasureExactly) == SLMeasureModeDefinite);
static_assert(static_cast<int>(NLMeasureAtMost) == SLMeasureModeAtMost);

FloatSize measureView(void* context, const sl::Constraints& constraints, bool) {
  auto* node = static_cast<NLNode*>(context);
  const auto& horizontal = constraints[sl::kHorizontal];
  const auto& vertical = constraints[sl::kVertical];
  const auto widthMode = static_cast<NLConstraintMode>(horizontal.Mode());
  const auto heightMode = static_cast<NLConstraintMode>(vertical.Mode());
  const float width = widthMode == NLMeasureUndefined ? NAN : horizontal.Size();
  const float height = heightMode == NLMeasureUndefined ? NAN : vertical.Size();
  if (widthMode == NLMeasureExactly && heightMode == NLMeasureExactly) {
    return {width, height};
  }
  const NLSize size = node->measure(node->measureContext, width, widthMode, height, heightMode);
  return {size.width, size.height};
}

float measuredAxisSize(float solved, float rendered, float scale) {
  constexpr double tolerance = 0.0001;
  const double solvedPixels = static_cast<double>(solved) * scale;
  const double renderedPixels = static_cast<double>(rendered) * scale;
  if (renderedPixels + tolerance >= solvedPixels)
    return rendered;
  return static_cast<float>(std::ceil(solvedPixels - tolerance) / scale);
}

void apply(NLNode& node, const NLNode& root) {
  if (!node.IsDirty())
    return;

  // Starlight dirties the ancestor path when a descendant changes frame.
  // Read its result flag before acknowledging the node and descending.
  const bool changed = node.GetHasNewLayout();
  node.MarkUpdated();
  if (changed && node.applyFrame != nullptr) {
    const auto& frame = node.GetLayoutResult();
    const auto size = node.renderingSize();
    const float x = &node == &root ? 0.f : frame.offset_.X();
    const float y = &node == &root ? 0.f : frame.offset_.Y();
    node.applyFrame(node.frameContext, x, y, size.width_, size.height_);
  }
  for (auto* child = node.FirstChild(); child; child = child->Next()) {
    apply(*static_cast<NLNode*>(child), root);
  }
}

} // namespace

NLNode::NLNode(float pixelsPerPoint) : LayoutObject(layoutConfig()), style(defaultStyle()) {
  style.SetPhysicalPixelsPerLayoutUnit(pixelsPerPoint);
  style.SetDisplay(sl::DisplayType::kFlex);
  style.SetDirection(sl::DirectionType::kLtr);
  style.SetBoxSizing(sl::BoxSizingType::kBorderBox);
  SetLayoutStyle(&style);
  SetContext(this);
  MarkDirty();
}

FloatSize NLNode::renderingSize() const {
  auto size = layout_result_.size_;
  if (measure == nullptr)
    return size;
  const float scale = style.PhysicalPixelsPerLayoutUnit();
  if (!std::isfinite(scale) || scale <= 0.f)
    return size;
  // TODO: Remove when Starlight preserves measured leaf sizes in RoundToPixelGrid.
  // Upstream issue: https://github.com/lynx-family/lynx/issues/11496
  size.width_ = measuredAxisSize(GetBorderBoundWidth(), size.width_, scale);
  size.height_ = measuredAxisSize(GetBorderBoundHeight(), size.height_, scale);
  return size;
}

NLNodeRef NLCreate(float pixelsPerPoint) {
  return new NLNode(pixelsPerPoint);
}

void NLDestroy(NLNodeRef node) {
  if (auto* parent = node->ParentLayoutObject()) {
    parent->MarkDirty();
  }
  delete node;
}

void NLSetScale(NLNodeRef node, float pixelsPerPoint) {
  if (node->style.PhysicalPixelsPerLayoutUnit() == pixelsPerPoint)
    return;
  node->style.SetPhysicalPixelsPerLayoutUnit(pixelsPerPoint);
  node->MarkDirty();
}

void NLSetMeasureCallback(NLNodeRef node, void* context, NLMeasureCallback callback) {
  node->measureContext = context;
  node->measure = callback;
  node->SetSLMeasureFunc(callback ? measureView : nullptr);
  node->MarkDirty();
}

void NLSetFrameCallback(NLNodeRef node, void* context, NLFrameCallback callback) {
  if (node->frameContext == context && node->applyFrame == callback)
    return;
  node->frameContext = context;
  node->applyFrame = callback;
  if (callback != nullptr)
    node->requestInitialFrame();
}

void NLMarkDirty(NLNodeRef node) {
  node->MarkDirty();
}
bool NLIsDirty(NLNodeRef node) {
  return node->IsDirty();
}

NLFrame NLGetFrame(NLNodeRef node) {
  const auto& frame = node->GetLayoutResult();
  const auto size = node->renderingSize();
  return {frame.offset_.X(), frame.offset_.Y(), size.width_, size.height_};
}

NLInsets NLGetInsets(NLNodeRef node) {
  const auto& frame = node->GetLayoutResult();
  return {
      frame.padding_[sl::kTop] + frame.border_[sl::kTop],
      frame.padding_[sl::kRight] + frame.border_[sl::kRight],
      frame.padding_[sl::kBottom] + frame.border_[sl::kBottom],
      frame.padding_[sl::kLeft] + frame.border_[sl::kLeft],
  };
}

NLNodeRef NLParent(NLNodeRef node) {
  return static_cast<NLNode*>(node->ParentLayoutObject());
}
NLNodeRef NLFirstChild(NLNodeRef node) {
  return static_cast<NLNode*>(node->FirstChild());
}
NLNodeRef NLNextSibling(NLNodeRef node) {
  return static_cast<NLNode*>(node->Next());
}
size_t NLChildCount(NLNodeRef node) {
  return node->GetChildCount();
}

void NLAppendChild(NLNodeRef parent, NLNodeRef child) {
  if (parent->LastChild() == child)
    return;
  if (auto* previous = NLParent(child))
    NLRemoveChild(previous, child);
  parent->AppendChild(child);
  parent->MarkDirty();
  child->updateHeight();
}

void NLInsertBefore(NLNodeRef parent, NLNodeRef child, NLNodeRef before) {
  const bool validReference = before != nullptr && before->parent() == parent;
#ifdef NITRO_DEBUG
  assert(validReference && "The reference node must belong to this parent");
#endif
  if (!validReference || child == before || child->Next() == before)
    return;
  if (auto* previous = NLParent(child))
    NLRemoveChild(previous, child);
  parent->InsertChildBefore(child, before);
  parent->MarkDirty();
  child->updateHeight();
}

void NLRemoveChild(NLNodeRef parent, NLNodeRef child) {
  if (child->parent() != parent)
    return;
  parent->RemoveChild(child);
  parent->MarkDirty();
  child->MarkDirty();
  child->updateHeight();
}

void NLSolve(NLNodeRef root, float width, float height) {
  sl::Constraints viewport;
  if (std::isfinite(width))
    viewport[sl::kHorizontal] = sl::OneSideConstraint::Definite(width);
  if (std::isfinite(height))
    viewport[sl::kVertical] = sl::OneSideConstraint::Definite(height);
  if (!root->IsDirty() && viewport == root->previousConstraints)
    return;
  root->previousConstraints = viewport;
  sl::Constraints constraints = viewport;
  if (!std::isfinite(width) || !std::isfinite(height)) {
    // Intrinsic portal roots use constraints supplied by their native view.
    root->UpdateConstraintsForViewport(constraints);
    if (std::isfinite(width))
      constraints[sl::kHorizontal] = viewport[sl::kHorizontal];
    if (std::isfinite(height))
      constraints[sl::kVertical] = viewport[sl::kVertical];
  }
  root->SetRoot(root);
  auto* box = root->GetBoxInfo();
  box->InitializeBoxInfo(constraints, *root, root->GetLayoutConfigs());
  root->ReLayoutWithConstraints(constraints);
}

void NLApplyLayout(NLNodeRef root) {
  apply(*root, *root);
}
