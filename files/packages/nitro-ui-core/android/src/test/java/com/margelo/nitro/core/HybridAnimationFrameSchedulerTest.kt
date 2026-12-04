package com.margelo.nitro.core

import android.os.Looper
import android.view.Choreographer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.LooperMode
import org.robolectric.shadows.ShadowChoreographer
import java.lang.reflect.InvocationHandler
import java.lang.reflect.Proxy

@RunWith(RobolectricTestRunner::class)
@LooperMode(LooperMode.Mode.PAUSED)
class HybridAnimationFrameSchedulerTest {
  private val mainLooper get() = shadowOf(Looper.getMainLooper())

  @Before
  fun setUp() {
    RuntimeResources.setActive(true)
    ShadowChoreographer.setPostFrameCallbackDelay(1)
  }

  @After
  fun tearDown() {
    RuntimeResources.close()
    ShadowChoreographer.reset()
  }

  @Test
  fun cancelInSameFrameSkipsLaterCallback() {
    val scheduler = HybridAnimationFrameScheduler()
    val events = mutableListOf<String>()
    var secondId = 0.0

    scheduler.requestAnimationFrame(callback { _ ->
      events += "A cancels B"
      scheduler.cancelAnimationFrame(secondId)
    })
    secondId = scheduler.requestAnimationFrame(callback { _ ->
      events += "B"
    })

    runOneFrame()

    assertEquals(listOf("A cancels B"), events)
    runOneFrame()
    assertEquals(listOf("A cancels B"), events)
    scheduler.close()
  }

  @Test
  fun requestDuringFrameRunsOnNextFrameOnlyOnce() {
    val scheduler = HybridAnimationFrameScheduler()
    val events = mutableListOf<String>()

    scheduler.requestAnimationFrame(callback { _ ->
      events += "D requests F"
      scheduler.requestAnimationFrame(callback { __ ->
        events += "F"
      })
    })
    scheduler.requestAnimationFrame(callback { _ ->
      events += "E"
    })

    runOneFrame()
    assertEquals(listOf("D requests F", "E"), events)

    runOneFrame()
    assertEquals(listOf("D requests F", "E", "F"), events)

    runOneFrame()
    assertEquals(listOf("D requests F", "E", "F"), events)
    scheduler.close()
  }

  @Test
  fun cancelBeforeFrameRemovesCallback() {
    val scheduler = HybridAnimationFrameScheduler()
    val events = mutableListOf<String>()

    val id = scheduler.requestAnimationFrame(callback { _ ->
      events += "should not run"
    })
    scheduler.cancelAnimationFrame(id)

    runOneFrame()

    assertTrue(events.isEmpty())
    scheduler.close()
  }

  private fun runOneFrame() {
    mainLooper.idleFor(java.time.Duration.ofMillis(1))
    mainLooper.idle()
  }

  @Suppress("UNCHECKED_CAST")
  private fun callback(block: (Double) -> Unit): Callback<(Double) -> Unit> {
    val handler = InvocationHandler { _, method, args ->
      when (method.name) {
        "callSync" -> {
          block((args?.get(0) as Number).toDouble())
          Unit
        }
        "equals" -> false
        "hashCode" -> System.identityHashCode(block)
        "toString" -> "TestCallback"
        else -> throw UnsupportedOperationException("Unexpected method: ${method.name}")
      }
    }
    return Proxy.newProxyInstance(
      javaClass.classLoader,
      arrayOf(Callback::class.java),
      handler,
    ) as Callback<(Double) -> Unit>
  }
}
