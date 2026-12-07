#include <NitroLayoutStarlight.h>
#include <cmath>
#include <cstdlib>
#include <iostream>

static void expectNear(const char* label, float actual, float expected) {
  if (std::fabs(actual - expected) > 0.01f) {
    std::cerr << label << " expected " << expected << " got " << actual << "\n";
    std::exit(1);
  }
}

static NLNodeRef leaf(float width, float height) {
  auto node = NLNodeNew();
  NLSetWidth(node, width, NLPoint);
  NLSetHeight(node, height, NLPoint);
  return node;
}

int main() {
  auto root = NLNodeNew();
  NLSetWidth(root, 200, NLPoint);
  NLSetHeight(root, 120, NLPoint);

  auto scroll = NLNodeNew();
  NLSetOverflow(scroll, NLOverflowScroll);
  NLSetFlexDirection(scroll, NLFlexDirectionRow);
  NLSetWidth(scroll, 200, NLPoint);
  NLSetHeight(scroll, 120, NLPoint);
  NLAppendChild(root, scroll);

  auto content = NLNodeNew();
  NLSetFlexDirection(content, NLFlexDirectionRow);
  NLSetFlexShrink(content, 0);
  NLAppendChild(scroll, content);
  NLAppendChild(content, leaf(150, 40));
  NLAppendChild(content, leaf(150, 40));

  NLSolve(root, 200, 120);
  auto contentLayout = NLGetLayout(content);
  std::cout << "horizontal content width=" << contentLayout.size.width << " height=" << contentLayout.size.height << "\n";
  expectNear("horizontal content width", contentLayout.size.width, 300);

  auto vRoot = NLNodeNew();
  NLSetWidth(vRoot, 120, NLPoint);
  NLSetHeight(vRoot, 200, NLPoint);

  auto vScroll = NLNodeNew();
  NLSetOverflow(vScroll, NLOverflowScroll);
  NLSetWidth(vScroll, 120, NLPoint);
  NLSetHeight(vScroll, 200, NLPoint);
  NLAppendChild(vRoot, vScroll);

  auto vContent = NLNodeNew();
  NLAppendChild(vScroll, vContent);
  NLAppendChild(vContent, leaf(80, 150));
  NLAppendChild(vContent, leaf(80, 150));

  NLSolve(vRoot, 120, 200);
  auto vLayout = NLGetLayout(vContent);
  std::cout << "vertical content width=" << vLayout.size.width << " height=" << vLayout.size.height << "\n";
  expectNear("vertical content height", vLayout.size.height, 300);

  auto dRoot = NLNodeNew();
  NLSetWidth(dRoot, 200, NLPoint);
  NLSetHeight(dRoot, 120, NLPoint);
  auto dScroll = NLNodeNew();
  NLSetOverflow(dScroll, NLOverflowScroll);
  NLSetWidth(dScroll, 200, NLPoint);
  NLSetHeight(dScroll, 120, NLPoint);
  NLAppendChild(dRoot, dScroll);
  auto dContent = NLNodeNew();
  NLSetFlexDirection(dContent, NLFlexDirectionRow);
  NLSetFlexShrink(dContent, 0);
  NLAppendChild(dScroll, dContent);
  NLAppendChild(dContent, leaf(150, 40));
  NLAppendChild(dContent, leaf(150, 40));
  NLSetFlexDirection(dScroll, NLFlexDirectionRow);
  NLSolve(dRoot, 200, 120);
  auto dLayout = NLGetLayout(dContent);
  std::cout << "updated-direction content width=" << dLayout.size.width << "\n";
  expectNear("updated-direction content width", dLayout.size.width, 300);

  auto eRoot = NLNodeNew();
  NLSetWidth(eRoot, 200, NLPoint);
  NLSetHeight(eRoot, 120, NLPoint);
  auto eScroll = NLNodeNew();
  NLSetOverflow(eScroll, NLOverflowScroll);
  NLSetFlexDirection(eScroll, NLFlexDirectionRow);
  NLSetWidth(eScroll, 200, NLPoint);
  NLSetHeight(eScroll, 120, NLPoint);
  NLAppendChild(eRoot, eScroll);
  auto eContent = NLNodeNew();
  NLSetWidth(eContent, 180, NLPoint);
  NLSetFlexDirection(eContent, NLFlexDirectionRow);
  NLAppendChild(eScroll, eContent);
  NLAppendChild(eContent, leaf(150, 40));
  NLAppendChild(eContent, leaf(150, 40));
  NLSolve(eRoot, 200, 120);
  auto eLayout = NLGetLayout(eContent);
  std::cout << "explicit-width content width=" << eLayout.size.width << "\n";
  expectNear("explicit-width content width", eLayout.size.width, 180);

  return 0;
}
