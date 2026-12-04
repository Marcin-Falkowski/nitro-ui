package com.margelo.nitro.core

class Callback<F>(val function: F)

internal fun Callback<(Double) -> Unit>.callOnUI(timestamp: Double) {
  function(timestamp)
}

internal object RuntimeResources {
  fun register(resource: AutoCloseable) {}
  fun unregister(resource: AutoCloseable) {}
}

abstract class HybridAnimationFrameSchedulerSpec {
  abstract fun requestAnimationFrame(callback: Callback<(Double) -> Unit>): Double
  abstract fun cancelAnimationFrame(id: Double)
  open fun dispose() {}
  interface Companion {
    fun constructor(): HybridAnimationFrameSchedulerSpec
  }
}
