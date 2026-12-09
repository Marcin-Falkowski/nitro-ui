package com.margelo.nitro.renderer

fun main() {
  val ratios = doubleArrayOf(0.0, 0.0005, 0.001, 0.002, 0.02, 0.05, 0.1, 0.3, 0.5, 0.8, 0.99, 0.9999, 1.0, 1.5, 2.0, 10.0)
  var failures = 0
  println("ratio | f(0) | f(0.5) | f(0.999) | f(1) | snapAtEnd | maxValue | minValue | early(0.01) | nonFinite")
  for (r in ratios) {
    val s = SpringInterpolator(r)
    var maxV = -1e9; var minV = 1e9; var nonFinite = 0
    for (i in 0..100000) {
      val v = s.getInterpolation(i / 100000f).toDouble()
      if (!v.isFinite()) nonFinite++
      maxV = maxOf(maxV, v); minV = minOf(minV, v)
    }
    val last = s.getInterpolation(Math.nextDown(1f)).toDouble()
    val snap = 1.0 - last
    println("%.4f | %.4f | %.5f | %.6f | %.4f | %+.6f | %.5f | %.5f | %.6f | %d".format(r, s.getInterpolation(0f), s.getInterpolation(0.5f), s.getInterpolation(0.999f), s.getInterpolation(1f), snap, maxV, minV, s.getInterpolation(0.01f), nonFinite))
    if (s.getInterpolation(0f) != 0f) { println("FAIL f(0)!=0 for $r"); failures++ }
    if (s.getInterpolation(1f) != 1f) { println("FAIL f(1)!=1 for $r"); failures++ }
    if (nonFinite > 0) { println("FAIL nonfinite for $r"); failures++ }
    if (r >= 1.0 && Math.abs(snap) > 0.0011) { println("FAIL critical snap >0.1% for $r"); failures++ }
    if (r > 0.0 && r < 1.0 && Math.abs(snap) > 0.0011) println("NOTE underdamped snap ${"%.4f".format(snap * 100)}% of travel for $r")
  }
  println(if (failures == 0) "ALL CHECKS PASSED" else "FAILURES=$failures")
  if (failures > 0) System.exit(1)
}
