package com.margelo.nitro.core

import android.os.Looper
import java.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode
import org.robolectric.shadows.ShadowChoreographer

@RunWith(RobolectricTestRunner::class)
@Config(manifest = Config.NONE, sdk = [34])
@LooperMode(LooperMode.Mode.PAUSED)
class SchedulerTest {
  private val interval = Duration.ofMillis(16)

  @Before fun pauseFrames() {
    ShadowChoreographer.setPaused(true)
    ShadowChoreographer.setFrameDelay(interval)
  }

  private fun frame() {
    val main = Looper.getMainLooper()
    val clock = shadowOf(main)
    clock.idleFor(interval)
  }

  @Test fun cancelWithinTheSameFrame() {
    val scheduler = HybridAnimationFrameScheduler()
    val calls = mutableListOf<String>()
    var secondId = 0.0
    val first = Callback<(Double) -> Unit> {
      calls += "cancelling"
      scheduler.cancelAnimationFrame(secondId)
    }
    val second = Callback<(Double) -> Unit> { calls += "cancelled callback ran" }
    scheduler.requestAnimationFrame(first)
    secondId = scheduler.requestAnimationFrame(second)
    frame()
    println("Same-frame callback sequence: $calls")
    val expected = listOf("cancelling")
    assertEquals(expected, calls)
  }

  @Test fun deferNewCallbackUntilNextFrame() {
    val scheduler = HybridAnimationFrameScheduler()
    val calls = mutableListOf<String>()
    val later = Callback<(Double) -> Unit> { calls += "next" }
    val first = Callback<(Double) -> Unit> {
      calls += "first"
      scheduler.requestAnimationFrame(later)
    }
    scheduler.requestAnimationFrame(first)
    frame()
    val firstFrame = listOf("first")
    assertEquals(firstFrame, calls)
    frame()
    frame()
    println("Deferred callback sequence: $calls")
    val expected = listOf("first", "next")
    assertEquals(expected, calls)
  }
}
