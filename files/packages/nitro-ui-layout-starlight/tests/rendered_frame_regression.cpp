#include <NitroLayoutStarlight.h>
#include <NitroLayout/Layout.h>
#include <cmath>
#include <cstdio>
#include <cstdlib>

namespace {

NLSize measureText(void*, float, NLConstraintMode, float, NLConstraintMode) {
  return {359.0f / 2.625f, 20.0f / 2.625f};
}

void check(bool condition, const char* message) {
  if (!condition) {
    std::fprintf(stderr, "%s\n", message);
    std::exit(1);
  }
}

} // namespace

int main() {
  constexpr float scale = 2.625f;
  constexpr float measuredWidthPx = 359.0f;
  constexpr float measuredHeightPx = 20.0f;
  constexpr float measuredWidthPt = measuredWidthPx / scale;
  constexpr float measuredHeightPt = measuredHeightPx / scale;

  NLNodeRef root = NLCreate(scale);
  NLNodeRef text = NLCreate(scale);

  NLSetWidth(root, measuredWidthPt + 40.0f / scale, NLPoint);
  NLSetHeight(root, 200.0f / scale, NLPoint);
  NLSetAlignItems(root, NLCenter);
  NLSetJustifyContent(root, NLCenter);
  NLSetMeasureCallback(text, nullptr, measureText);
  NLInsertChild(root, text, 0);

  NLLayout(root, NAN, NAN, NLLTR);
  const NLFrame frame = NLGetFrame(text);

  const long widthPx = std::lround(frame.width * scale);
  const long heightPx = std::lround(frame.height * scale);

  std::printf("frame x=%f y=%f width=%f height=%f -> %ld x %ld px\n", frame.x, frame.y, frame.width, frame.height, widthPx, heightPx);

  check(widthPx >= static_cast<long>(measuredWidthPx), "measured node width rounded below measured pixel width");
  check(heightPx >= static_cast<long>(measuredHeightPx), "measured node height rounded below measured pixel height");

  NLDestroy(root);
  return 0;
}
