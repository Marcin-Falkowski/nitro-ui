#include "Node.hpp"
#include <cmath>
#include <cstdio>

namespace {
struct Leaf { float px = 0; float hpx = 42; float scale = 1; };
NLSize measureLeaf(void* ctx, float, NLConstraintMode, float, NLConstraintMode) {
  auto* l = static_cast<Leaf*>(ctx);
  return {l->px / l->scale, l->hpx / l->scale};
}
struct Rec { bool has = false; NLFrame f{}; long count = 0; };
void onFrame(void* ctx, float x, float y, float w, float h) {
  auto* r = static_cast<Rec*>(ctx);
  r->has = true; r->f = {x, y, w, h}; r->count++;
}

struct Tree {
  float scale;
  NLNodeRef n[5];  // root,row,a,b,c
  Leaf leaf[3];
  Rec rec[5];
  explicit Tree(float s) : scale(s) {
    for (auto& l : leaf) l.scale = s;
    for (auto& x : n) x = NLCreate(s);
    NLSetFlexDirection(n[0], NLColumn);
    NLSetAlignItems(n[0], NLAlignStart);
    NLSetFlexDirection(n[1], NLRow);
    NLSetAlignItems(n[1], NLAlignStart);
    NLAppendChild(n[0], n[1]);
    for (int i = 0; i < 3; i++) {
      NLAppendChild(n[1], n[2 + i]);
      NLSetMeasureCallback(n[2 + i], &leaf[i], measureLeaf);
    }
    NLSetPadding(n[4], NLLeft, 12, NLPoint);
    NLSetPadding(n[4], NLRight, 12, NLPoint);
    for (int i = 0; i < 5; i++) NLSetFrameCallback(n[i], &rec[i], onFrame);
  }
  ~Tree() {
    for (int i = 2; i < 5; i++) { NLRemoveChild(n[1], n[i]); NLDestroy(n[i]); }
    NLRemoveChild(n[0], n[1]);
    NLDestroy(n[1]);
    NLDestroy(n[0]);
  }
  void configure(float pad, float margin, float wa, float wb, float wc) {
    NLSetPadding(n[1], NLLeft, pad, NLPoint);
    NLSetMargin(n[1], NLLeft, margin, NLPoint);
    leaf[0].px = wa; leaf[1].px = wb; leaf[2].px = wc;
    for (int i = 2; i < 5; i++) NLMarkDirty(n[i]);
    NLSolve(n[0], 400, 800);
    NLApplyLayout(n[0]);
  }
};

struct Stats { long cases = 0, widthLoss = 0, emittedWidthLoss = 0, contentLoss = 0, edgeGap = 0, stale = 0, freshDiff = 0; };
bool nearInt(double v) { return std::fabs(v - std::round(v)) < 1e-3; }
bool eq(float x, float y) { return std::fabs(x - y) < 1e-4f; }
bool sameF(NLFrame p, NLFrame q) { return eq(p.x, q.x) && eq(p.y, q.y) && eq(p.width, q.width) && eq(p.height, q.height); }
int printed = 0;
void example(const char* kind, float sc, float pad, float margin, float wa, double detailA, double detailB) {
  if (printed++ < 8)
    std::printf("  example %s scale=%.3f pad=%.3f margin=%.4f wa=%.0f : %.5f vs %.5f\n", kind, sc, pad, margin, wa, detailA, detailB);
}

void check(Tree& t, Stats& s, Tree* fresh, float pad, float margin, float wa) {
  const double sc = t.scale;
  s.cases++;
  for (int i = 0; i < 2; i++) {
    NLNode* node = t.n[2 + i];
    double u = node->GetBorderBoundWidth() * sc;
    if (!nearInt(u)) continue;
    double f = NLGetFrame(node).width * sc;
    if (std::fabs(f - std::round(u)) > 0.01) { s.widthLoss++; example("widthLoss(px frame vs unrounded)", t.scale, pad, margin, wa, f, u); }
    double e = t.rec[2 + i].f.width * sc;
    if (std::fabs(e - std::round(u)) > 0.01) s.emittedWidthLoss++;
  }
  {
    NLNode* node = t.n[4];
    double u = (node->GetBorderBoundWidth() - node->GetLayoutPaddingLeft() - node->GetLayoutPaddingRight() -
                node->GetLayoutBorderLeftWidth() - node->GetLayoutBorderRightWidth()) * sc;
    if (nearInt(u)) {
      auto f = NLGetFrame(node);
      auto in = NLGetInsets(node);
      double cpx = (f.width - in.left - in.right) * sc;
      if (std::fabs(cpx - std::round(u)) > 0.01) { s.contentLoss++; example("contentLoss(px)", t.scale, pad, margin, wa, cpx, u); }
    }
  }
  auto fa = NLGetFrame(t.n[2]), fb = NLGetFrame(t.n[3]), fc = NLGetFrame(t.n[4]);
  double g1 = (fa.x + fa.width - fb.x) * sc, g2 = (fb.x + fb.width - fc.x) * sc;
  if (std::fabs(g1) > 0.01 || std::fabs(g2) > 0.01) { s.edgeGap++; example("edgeGap(px)", t.scale, pad, margin, wa, g1, g2); }
  for (int k = 0; k < 5; k++) {
    NLFrame exp = NLGetFrame(t.n[k]);
    if (k == 0) { exp.x = 0; exp.y = 0; }
    if (!t.rec[k].has || !sameF(t.rec[k].f, exp)) { s.stale++; example("staleEmission(node idx, emitted w px)", t.scale, pad, margin, wa, k, t.rec[k].f.width * sc); }
  }
  if (fresh) {
    for (int k = 1; k < 5; k++) {
      if (!sameF(NLGetFrame(t.n[k]), NLGetFrame(fresh->n[k]))) { s.freshDiff++; example("freshDiff(node idx)", t.scale, pad, margin, wa, k, 0); break; }
    }
  }
}
}  // namespace

int main() {
  int failures = 0;
  {
    // Reported case: 2.625 px/pt, 20pt left padding, 119 px label.
    Tree t(2.625f);
    t.configure(20, 0, 119, 80, 50);
    const double sc = 2.625;
    auto fa = NLGetFrame(t.n[2]), fb = NLGetFrame(t.n[3]);
    double u = static_cast<NLNode*>(t.n[2])->GetBorderBoundWidth() * sc;
    std::printf("REPORTED a: x=%.3fpx w=%.3fpx (unrounded %.5fpx) emitted_w=%.3fpx  b.x=%.3fpx  a.right=%.3fpx\n",
                fa.x * sc, fa.width * sc, u, t.rec[2].f.width * sc, fb.x * sc, (fa.x + fa.width) * sc);
    Stats s;
    check(t, s, nullptr, 20, 0, 119);
    std::printf("REPORTED widthLoss=%ld edgeGap=%ld contentLoss=%ld stale=%ld\n", s.widthLoss, s.edgeGap, s.contentLoss, s.stale);
    failures += s.widthLoss + s.edgeGap + s.contentLoss + s.stale;
  }
  const float scales[] = {2.625f, 2.75f, 3.5f, 1.75f, 3.0f, 2.0f, 2.2f};
  for (float sc : scales) {
    Stats s;
    Tree persistent(sc);
    for (int pi = 0; pi <= 192; pi++) {
      float pad = pi * 0.125f;
      for (int wa = 1; wa <= 160; wa++) {
        float margin = std::fmod(pad * 0.37f + wa * 0.013f, 5.0f);
        float wb = 20 + (wa * 7) % 97;
        float wc = 10 + (wa * 13) % 61;
        persistent.configure(pad, margin, (float)wa, wb, wc);
        Tree fresh(sc);
        fresh.configure(pad, margin, (float)wa, wb, wc);
        check(persistent, s, &fresh, pad, margin, (float)wa);
      }
    }
    std::printf("SCALE %.3f cases=%ld widthLoss=%ld emittedWidthLoss=%ld contentLoss=%ld edgeGap=%ld staleEmission=%ld freshDiff=%ld\n",
                sc, s.cases, s.widthLoss, s.emittedWidthLoss, s.contentLoss, s.edgeGap, s.stale, s.freshDiff);
    failures += s.widthLoss + s.emittedWidthLoss + s.contentLoss + s.edgeGap + s.stale + s.freshDiff;
  }
  std::printf("RESULT %s total_failures=%d\n", failures ? "FAIL" : "PASS", failures);
  return failures ? 1 : 0;
}
