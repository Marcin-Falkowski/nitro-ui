#include <NitroLayout/Layout.h>

#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>

struct FrameLog {
  std::vector<NLFrame> frames;
};

static NLSize measureFixed(void* context, float, NLConstraintMode, float, NLConstraintMode) {
  auto* size = static_cast<NLSize*>(context);
  return *size;
}

static void recordFrame(void* context, float x, float y, float width, float height) {
  auto* log = static_cast<FrameLog*>(context);
  log->frames.push_back({x, y, width, height});
}

static bool nearly(float a, float b, float eps = 0.0001f) {
  return std::fabs(a - b) <= eps;
}

static void expect(bool condition, const char* message) {
  if (!condition) {
    std::fprintf(stderr, "FAIL: %s\n", message);
    std::exit(1);
  }
}

static int px(float points, float scale) {
  return static_cast<int>(std::lround(points * scale));
}

int main() {
  constexpr float scale = 2.625f;

  // Case 1: measured 119 px width at 20 pt left padding keeps its full width
  // and ends exactly where the sibling starts.
  NLNodeRef root = NLCreate(scale);
  NLNodeRef row = NLCreate(scale);
  NLNodeRef text = NLCreate(scale);
  NLNodeRef sibling = NLCreate(scale);
  NLAppendChild(root, row);
  NLAppendChild(row, text);
  NLAppendChild(row, sibling);
  NLSetFlexDirection(row, NLRow);
  NLSetPadding(row, NLLeft, 20.f, NLPoint);
  NLSetWidth(root, 200.f, NLPoint);
  NLSetHeight(root, 50.f, NLPoint);
  NLSetHeight(row, 20.f, NLPoint);
  NLSetHeight(sibling, 20.f, NLPoint);
  NLSetWidth(sibling, 10.f, NLPoint);
  NLSize textSize{119.f / scale, 20.f / scale};
  NLSetMeasureCallback(text, &textSize, measureFixed);
  NLSolve(root, 200.f, 50.f);
  NLFrame textFrame = NLGetFrame(text);
  NLFrame siblingFrame = NLGetFrame(sibling);
  expect(px(textFrame.width, scale) == 119, "measured text width should stay 119 px");
  expect(px(textFrame.x, scale) == 53, "text should start at rounded 52.5 px => 53 px");
  expect(px(textFrame.x + textFrame.width, scale) == px(siblingFrame.x, scale), "shared edge between text and sibling should match");

  // Case 2: explicit width 100 pt should not overlap following sibling.
  NLNodeRef root2 = NLCreate(scale);
  NLNodeRef row2 = NLCreate(scale);
  NLNodeRef fixed = NLCreate(scale);
  NLNodeRef sib2 = NLCreate(scale);
  NLAppendChild(root2, row2);
  NLAppendChild(row2, fixed);
  NLAppendChild(row2, sib2);
  NLSetFlexDirection(row2, NLRow);
  NLSetPadding(row2, NLLeft, 20.f, NLPoint);
  NLSetWidth(root2, 300.f, NLPoint);
  NLSetHeight(root2, 50.f, NLPoint);
  NLSetWidth(fixed, 100.f, NLPoint);
  NLSetHeight(fixed, 20.f, NLPoint);
  NLSetWidth(sib2, 10.f, NLPoint);
  NLSetHeight(sib2, 20.f, NLPoint);
  NLSolve(root2, 300.f, 50.f);
  NLFrame fixedFrame = NLGetFrame(fixed);
  NLFrame sib2Frame = NLGetFrame(sib2);
  expect(px(fixedFrame.x + fixedFrame.width, scale) == px(sib2Frame.x, scale), "explicit width node should end where sibling starts");

  // Case 3: padding preserves interior measured width.
  NLNodeRef root3 = NLCreate(scale);
  NLNodeRef row3 = NLCreate(scale);
  NLNodeRef padded = NLCreate(scale);
  NLAppendChild(root3, row3);
  NLAppendChild(row3, padded);
  NLSetFlexDirection(row3, NLRow);
  NLSetWidth(root3, 300.f, NLPoint);
  NLSetHeight(root3, 60.f, NLPoint);
  NLSetPadding(padded, NLLeft, 12.f, NLPoint);
  NLSetPadding(padded, NLRight, 12.f, NLPoint);
  NLSize paddedTextSize{119.f / scale, 20.f / scale};
  NLSetMeasureCallback(padded, &paddedTextSize, measureFixed);
  NLSolve(root3, 300.f, 60.f);
  NLFrame paddedFrame = NLGetFrame(padded);
  NLInsets paddedInsets = NLGetInsets(padded);
  const int contentWidthPx = px(paddedFrame.width - paddedInsets.left - paddedInsets.right, scale);
  expect(contentWidthPx == 119, "content width inside padding should stay 119 px");

  // Case 4: descendant re-emits when only ancestor fractional shift changes corrected frame.
  NLNodeRef root4 = NLCreate(scale);
  NLNodeRef moving = NLCreate(scale);
  NLNodeRef measured = NLCreate(scale);
  NLAppendChild(root4, moving);
  NLAppendChild(moving, measured);
  NLSetWidth(root4, 200.f, NLPoint);
  NLSetHeight(root4, 50.f, NLPoint);
  NLSetHeight(moving, 20.f, NLPoint);
  NLSetHeight(measured, 20.f, NLPoint);
  NLSetWidth(measured, 10.f, NLPoint);
  FrameLog rootLog, movingLog, measuredLog;
  NLSetFrameCallback(root4, &rootLog, recordFrame);
  NLSetFrameCallback(moving, &movingLog, recordFrame);
  NLSetFrameCallback(measured, &measuredLog, recordFrame);
  NLSolve(root4, 200.f, 50.f);
  NLApplyLayout(root4);
  const size_t firstMeasuredCount = measuredLog.frames.size();
  expect(firstMeasuredCount == 1, "initial apply should emit measured child once");
  NLSetMargin(moving, NLLeft, 0.19f, NLPoint);
  NLSolve(root4, 200.f, 50.f);
  NLApplyLayout(root4);
  expect(measuredLog.frames.size() == 2, "fractional ancestor shift crossing pixel boundary should re-emit descendant");
  expect(px(measuredLog.frames[0].x, scale) != px(measuredLog.frames[1].x, scale), "descendant corrected x should actually change after ancestor shift");

  std::puts("PASS");
  return 0;
}
