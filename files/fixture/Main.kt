package com.margelo.nitro.links

import android.content.Intent
import android.net.Uri
import com.margelo.nitro.core.Callback
import kotlin.system.exitProcess

fun view(url: String) = Intent(Intent.ACTION_VIEW, Uri.parse(url))

fun listener(into: MutableList<String>) = Callback<(String) -> Unit>({ u -> into.add(u) })

fun main() {
  val a = "nitrowidgets://events/Standup"
  val b = "nitrowidgets://events/Lunch"
  var failed = false

  // 1. Cold launch from widget link A; JS attaches its listener after Activity.onCreate.
  val run1 = mutableListOf<String>()
  HybridLinking.receive(view(a), launching = true)
  HybridLinking.setOnURL(listener(run1))
  println("S1 cold launch A -> delivered=$run1 expected=[$a]")
  if (run1 != listOf(a)) failed = true

  // 2. Rotation: recreated Activity carries the same Intent; should NOT redeliver.
  HybridLinking.receive(view(a), launching = true)
  println("S2 rotation same intent -> delivered=$run1 expected=[$a]")
  if (run1 != listOf(a)) failed = true

  // 3. User leaves (Activity finished, ViewModel/JS session torn down, listener removed),
  //    process stays alive; user taps the SAME widget row again -> new Activity.
  HybridLinking.setOnURL(null)
  val run2 = mutableListOf<String>()
  HybridLinking.receive(view(a), launching = true)
  HybridLinking.setOnURL(listener(run2))
  println("S3 new Activity, same link A after finish -> delivered=$run2 expected=[$a]")
  if (run2 != listOf(a)) { println("FAIL S3: relaunch with same URL was dropped"); failed = true }

  // 4. Control: new Activity with a different link B is delivered.
  HybridLinking.setOnURL(null)
  val run3 = mutableListOf<String>()
  HybridLinking.receive(view(b), launching = true)
  HybridLinking.setOnURL(listener(run3))
  println("S4 new Activity, different link B -> delivered=$run3 expected=[$b]")
  if (run3 != listOf(b)) failed = true

  if (failed) { println("RESULT: FAIL"); exitProcess(1) }
  println("RESULT: PASS")
}
