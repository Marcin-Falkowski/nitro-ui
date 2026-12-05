#include <NitroLayout/Layout.h>

#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>

struct FrameLog { std::vector<NLFrame> frames; };

static NLSize measureFixed(void* context, float, NLConstraintMode, float, NLConstraintMode) {
  return *static_cast<NLSize*>(context);
}

static void recordFrame(void* context, float x, float y, float width, float height) {
  static_cast<FrameLog*>(context)->frames.push_back({x, y, width, height});
}

static int px(float points, float scale) { return static_cast<int>(std::lround(points * scale)); }

static void expect(bool condition, const char* message) {
  if (!condition) {
    std::fprintf(stderr, "FAIL: %s\n", message);
    std::exit(1);
  }
}

int main() {
  constexpr float scale = 2.625f;

  NLNodeRef root = NLCreate(scale), row = NLCreate(scale), text = NLCreate(scale), sibling = NLCreate(scale);
  NLAppendChild(root, row); NLAppendChild(row, text); NLAppendChild(row, sibling);
  NLSetFlexDirection(row, NLRow); NLSetPadding(row, NLLeft, 20.f, NLPoint);
  NLSetWidth(root, 200.f, NLPoint); NLSetHeight(root, 50.f, NLPoint);
  NLSetHeight(row, 20.f, NLPoint); NLSetHeight(sibling, 20.f, NLPoint); NLSetWidth(sibling, 10.f, NLPoint);
  NLSize textSize{119.f / scale, 20.f / scale}; NLSetMeasureCallback(text, &textSize, measureFixed);
  NLSolve(root, 200.f, 50.f);
  auto textFrame = NLGetFrame(text); auto siblingFrame = NLGetFrame(sibling);
  expect(px(textFrame.width, scale) == 119, "measured text width should stay 119 px");
  expect(px(textFrame.x, scale) == 53, "text should start at 53 px after 20 pt padding");
  expect(px(textFrame.x + textFrame.width, scale) == px(siblingFrame.x, scale), "text right edge should equal sibling left edge");

  NLNodeRef root2 = NLCreate(scale), row2 = NLCreate(scale), fixed = NLCreate(scale), sib2 = NLCreate(scale);
  NLAppendChild(root2, row2); NLAppendChild(row2, fixed); NLAppendChild(row2, sib2);
  NLSetFlexDirection(row2, NLRow); NLSetPadding(row2, NLLeft, 20.f, NLPoint);
  NLSetWidth(root2, 300.f, NLPoint); NLSetHeight(root2, 50.f, NLPoint);
  NLSetWidth(fixed, 100.f, NLPoint); NLSetHeight(fixed, 20.f, NLPoint); NLSetWidth(sib2, 10.f, NLPoint); NLSetHeight(sib2, 20.f, NLPoint);
  NLSolve(root2, 300.f, 50.f);
  auto fixedFrame = NLGetFrame(fixed); auto sib2Frame = NLGetFrame(sib2);
  expect(px(fixedFrame.x + fixedFrame.width, scale) == px(sib2Frame.x, scale), "explicit width node should end where sibling starts");

  NLNodeRef root3 = NLCreate(scale), row3 = NLCreate(scale), padded = NLCreate(scale);
  NLAppendChild(root3, row3); NLAppendChild(row3, padded);
  NLSetFlexDirection(row3, NLRow); NLSetWidth(root3, 300.f, NLPoint); NLSetHeight(root3, 60.f, NLPoint);
  NLSetPadding(padded, NLLeft, 12.f, NLPoint); NLSetPadding(padded, NLRight, 12.f, NLPoint);
  NLSize paddedTextSize{119.f / scale, 20.f / scale}; NLSetMeasureCallback(padded, &paddedTextSize, measureFixed);
  NLSolve(root3, 300.f, 60.f);
  auto paddedFrame = NLGetFrame(padded); auto paddedInsets = NLGetInsets(padded);
  expect(px(paddedFrame.width - paddedInsets.left - paddedInsets.right, scale) == 119, "content width inside padding should stay 119 px");

  NLNodeRef root4 = NLCreate(scale), moving = NLCreate(scale), measured = NLCreate(scale);
  NLAppendChild(root4, moving); NLAppendChild(moving, measured);
  NLSetWidth(root4, 200.f, NLPoint); NLSetHeight(root4, 50.f, NLPoint);
  NLSetHeight(moving, 20.f, NLPoint); NLSetHeight(measured, 20.f, NLPoint); NLSetWidth(measured, 10.f, NLPoint);
  FrameLog rootLog, movingLog, measuredLog;
  NLSetFrameCallback(root4, &rootLog, recordFrame); NLSetFrameCallback(moving, &movingLog, recordFrame); NLSetFrameCallback(measured, &measuredLog, recordFrame);
  NLSolve(root4, 200.f, 50.f); NLApplyLayout(root4);
  expect(measuredLog.frames.size() == 1, "initial apply should emit measured child once");
  NLSetMargin(moving, NLLeft, 0.19f, NLPoint);
  NLSolve(root4, 200.f, 50.f); NLApplyLayout(root4);
  expect(measuredLog.frames.size() == 2, "ancestor fractional shift crossing a pixel boundary should re-emit descendant");
  expect(px(measuredLog.frames[0].x, scale) != px(measuredLog.frames[1].x, scale), "descendant corrected x should change after ancestor shift");

  std::puts("PASS");
}
