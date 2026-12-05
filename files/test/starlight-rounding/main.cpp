#include <NitroLayout/Layout.h>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>

struct Applied {
  NLFrame frame{NAN, NAN, NAN, NAN};
  int calls = 0;
};

static NLSize measureFixed(void* ctx, float, NLConstraintMode, float, NLConstraintMode) {
  auto* size = static_cast<NLSize*>(ctx);
  return *size;
}

static void recordFrame(void* ctx, float x, float y, float width, float height) {
  auto* a = static_cast<Applied*>(ctx);
  a->frame = {x, y, width, height};
  a->calls++;
}

static bool nearly(float a, float b) {
  return std::fabs(a - b) < 0.0001f;
}

static void expect(bool cond, const char* msg) {
  if (!cond) {
    std::fprintf(stderr, "FAIL: %s\n", msg);
    std::exit(1);
  }
}

int main() {
  constexpr float scale = 2.625f;
  constexpr float rootWidth = 400.0f / scale;
  constexpr float textWidth = 119.0f / scale;
  constexpr float textHeight = 20.0f;
  constexpr float leftPad = 20.0f;
  constexpr float siblingWidth = 30.0f;

  NLNodeRef root = NLNewNode(scale);
  NLSetWidth(root, rootWidth, NLPoint);
  NLSetFlexDirection(root, NLRow);
  NLSetPadding(root, NLLeft, leftPad, NLPoint);

  NLNodeRef text = NLNewNode(scale);
  NLSize textSize{textWidth, textHeight};
  NLSetMeasureFunc(text, &measureFixed, &textSize);
  Applied textApplied;
  NLSetApplyFrameFunc(text, &recordFrame, &textApplied);

  NLNodeRef sib = NLNewNode(scale);
  NLSetWidth(sib, siblingWidth, NLPoint);
  NLSetHeight(sib, textHeight, NLPoint);
  Applied sibApplied;
  NLSetApplyFrameFunc(sib, &recordFrame, &sibApplied);

  NLInsertChild(root, text, 0);
  NLInsertChild(root, sib, 1);

  NLLayout(root, rootWidth, NAN);

  auto tf = NLGetFrame(text);
  auto sf = NLGetFrame(sib);
  auto ti = NLGetInsets(text);

  std::printf("text frame x=%.6f w=%.6f calls=%d\n", tf.x, tf.width, textApplied.calls);
  std::printf("sibling frame x=%.6f w=%.6f calls=%d\n", sf.x, sf.width, sibApplied.calls);
  std::printf("text right px=%.3f sibling left px=%.3f\n", (tf.x + tf.width) * scale, sf.x * scale);
  std::printf("text insets l=%.6f r=%.6f\n", ti.left, ti.right);

  expect(nearly(tf.width * scale, 119.0f), "measured text width should stay 119 px");
  expect(nearly((tf.x + tf.width) * scale, sf.x * scale), "shared edge should stay exact after rounding");

  // Padding case: measured content width should survive inside horizontal padding.
  NLNodeRef padded = NLNewNode(scale);
  NLSetPadding(padded, NLLeft, 12.0f, NLPoint);
  NLSetPadding(padded, NLRight, 12.0f, NLPoint);
  NLSetMeasureFunc(padded, &measureFixed, &textSize);
  NLInsertChild(root, padded, 2);
  NLLayout(root, rootWidth, NAN);
  auto pf = NLGetFrame(padded);
  auto pi = NLGetInsets(padded);
  std::printf("padded frame w=%.6f insetL=%.6f insetR=%.6f contentPx=%.3f\n", pf.width, pi.left, pi.right,
              (pf.width - pi.left - pi.right) * scale);
  expect(nearly((pf.width - pi.left - pi.right) * scale, 119.0f), "content width inside padding should stay 119 px");

  // Re-emission case: descendant should get a new applied frame when only ancestor shifts subtree fractionally.
  Applied containerApplied;
  NLNodeRef container = NLNewNode(scale);
  NLSetApplyFrameFunc(container, &recordFrame, &containerApplied);
  NLSetFlexDirection(container, NLRow);
  NLInsertChild(container, root, 0);

  NLNodeRef portal = NLNewNode(scale);
  NLSetWidth(portal, rootWidth + 50.0f, NLPoint);
  NLSetHeight(portal, 200.0f, NLPoint);
  NLInsertChild(portal, container, 0);
  NLLayout(portal, rootWidth + 50.0f, NAN);
  int before = textApplied.calls;
  NLSetMargin(container, NLLeft, 1.0f / scale, NLPoint);
  NLLayout(portal, rootWidth + 50.0f, NAN);
  std::printf("text calls before=%d after=%d shifted x px=%.3f\n", before, textApplied.calls, NLGetFrame(text).x * scale);
  expect(textApplied.calls > before, "descendant should re-emit when ancestor fractional shift changes rounded frame");

  NLFreeNode(portal);
  return 0;
}
