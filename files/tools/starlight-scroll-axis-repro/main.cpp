#include <NitroLayout/Layout.h>

#include <cmath>
#include <cstdlib>
#include <iostream>
#include <string>

static void expectNear(const char* label, float actual, float expected) {
  if (std::fabs(actual - expected) > 0.01f) {
    std::cerr << label << " expected " << expected << " got " << actual << "\n";
    std::exit(1);
  }
}

static NLNodeRef box(float width, float height) {
  NLNodeRef node = NLCreate(1.f);
  NLSetWidth(node, width, NLPoint);
  NLSetHeight(node, height, NLPoint);
  return node;
}

int main() {
  {
    NLNodeRef root = NLCreate(1.f);
    NLSetWidth(root, 200.f, NLPoint);
    NLSetHeight(root, 100.f, NLPoint);

    NLNodeRef scroll = NLCreate(1.f);
    NLSetFlexDirection(scroll, NLRow);
    NLSetOverflow(scroll, NLOverflowScroll);

    NLNodeRef content = NLCreate(1.f);
    NLSetFlexDirection(content, NLRow);
    NLSetColumnGap(content, 8.f, NLPoint);
    NLSetFlexShrink(content, 0.f);

    NLAppendChild(content, box(150.f, 20.f));
    NLAppendChild(content, box(120.f, 20.f));
    NLAppendChild(scroll, content);
    NLAppendChild(root, scroll);

    NLSolve(root, 200.f, 100.f);

    NLFrame scrollFrame = NLGetFrame(scroll);
    NLFrame contentFrame = NLGetFrame(content);
    std::cout << "horizontal scroll width=" << scrollFrame.width << " contentWidth=" << contentFrame.width << "\n";
    expectNear("horizontal viewport width", scrollFrame.width, 200.f);
    expectNear("horizontal content width", contentFrame.width, 278.f);

    NLDestroy(root);
  }

  {
    NLNodeRef root = NLCreate(1.f);
    NLSetWidth(root, 100.f, NLPoint);
    NLSetHeight(root, 200.f, NLPoint);

    NLNodeRef scroll = NLCreate(1.f);
    NLSetOverflow(scroll, NLOverflowScroll);

    NLNodeRef content = NLCreate(1.f);
    NLSetFlexDirection(content, NLColumn);
    NLSetRowGap(content, 8.f, NLPoint);
    NLSetFlexShrink(content, 0.f);

    NLAppendChild(content, box(20.f, 150.f));
    NLAppendChild(content, box(20.f, 120.f));
    NLAppendChild(scroll, content);
    NLAppendChild(root, scroll);

    NLSolve(root, 100.f, 200.f);

    NLFrame scrollFrame = NLGetFrame(scroll);
    NLFrame contentFrame = NLGetFrame(content);
    std::cout << "vertical scroll height=" << scrollFrame.height << " contentHeight=" << contentFrame.height << "\n";
    expectNear("vertical viewport height", scrollFrame.height, 200.f);
    expectNear("vertical content height", contentFrame.height, 278.f);

    NLDestroy(root);
  }

  {
    NLNodeRef root = NLCreate(1.f);
    NLSetWidth(root, 200.f, NLPoint);
    NLSetHeight(root, 100.f, NLPoint);

    NLNodeRef scroll = NLCreate(1.f);
    NLSetFlexDirection(scroll, NLRow);
    NLSetOverflow(scroll, NLOverflowScroll);

    NLNodeRef content = NLCreate(1.f);
    NLSetWidth(content, 180.f, NLPoint);
    NLSetFlexDirection(content, NLRow);
    NLAppendChild(content, box(150.f, 20.f));
    NLAppendChild(content, box(120.f, 20.f));
    NLAppendChild(scroll, content);
    NLAppendChild(root, scroll);

    NLSolve(root, 200.f, 100.f);

    NLFrame contentFrame = NLGetFrame(content);
    std::cout << "explicit width contentWidth=" << contentFrame.width << "\n";
    expectNear("explicit content width", contentFrame.width, 180.f);

    NLDestroy(root);
  }

  {
    NLNodeRef root = NLCreate(1.f);
    NLSetWidth(root, 200.f, NLPoint);
    NLSetHeight(root, 100.f, NLPoint);

    NLNodeRef scroll = NLCreate(1.f);
    NLSetOverflow(scroll, NLOverflowScroll);

    NLNodeRef content = NLCreate(1.f);
    NLSetWidth(content, 50.f, NLPoint);
    NLAppendChild(scroll, content);
    NLAppendChild(root, scroll);
    NLSetFlexDirection(scroll, NLRow);

    NLSolve(root, 200.f, 100.f);
    NLFrame contentFrame = NLGetFrame(content);
    std::cout << "post-direction-change explicit width=" << contentFrame.width << "\n";
    expectNear("post-direction-change explicit width", contentFrame.width, 50.f);

    NLDestroy(root);
  }

  std::cout << "PASS\n";
  return 0;
}
