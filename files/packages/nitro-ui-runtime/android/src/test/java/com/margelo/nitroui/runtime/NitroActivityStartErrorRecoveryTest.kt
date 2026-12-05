package com.margelo.nitroui.runtime

import android.content.res.AssetManager
import android.os.Bundle
import androidx.lifecycle.ViewModelProvider
import java.io.File
import java.util.concurrent.atomic.AtomicInteger
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.Implementation
import org.robolectric.annotation.Implements
import org.robolectric.annotation.LooperMode
import org.robolectric.shadows.ShadowLooper

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowTestJSRuntime::class])
@LooperMode(LooperMode.Mode.PAUSED)
class NitroActivityStartErrorRecoveryTest {
  @After
  fun resetStatics() {
    NitroActivity.startErrorListeners.clear()
    ShadowTestJSRuntime.reset()
  }

  class RecoveringActivity : NitroActivity() {
    companion object {
      val releaseCalls = AtomicInteger(0)
      var firstBundle: File? = null
      var secondBundle: File? = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
      super.onCreate(savedInstanceState)
      window.decorView.layout(0, 0, 100, 100)
    }

    override fun releaseBundleFile(): File? {
      return when (releaseCalls.incrementAndGet()) {
        1 -> firstBundle
        else -> secondBundle
      }
    }
  }

  @Test
  fun listenerCanReloadAfterReleaseBundleThrowsAndFallbackBundleStarts() {
    RecoveringActivity.releaseCalls.set(0)
    RecoveringActivity.firstBundle = File("/tmp/failing.hbc")
    RecoveringActivity.secondBundle = File("/tmp/fallback.hbc")
    ShadowTestJSRuntime.failuresByPath[RecoveringActivity.firstBundle!!.absolutePath] = RuntimeException("boom")

    val notifiedBundles = mutableListOf<File?>()
    val notifiedErrors = mutableListOf<Throwable>()
    NitroActivity.startErrorListeners += NitroStartErrorListener { activity, bundle, error ->
      notifiedBundles += bundle
      notifiedErrors += error
      activity.reloadRuntime()
    }

    val controller = Robolectric.buildActivity(RecoveringActivity::class.java).setup()
    ShadowLooper.idleMainLooper()

    val activity = controller.get()
    val session = ViewModelProvider(activity)[NitroSession::class.java]

    assertEquals(listOf(RecoveringActivity.firstBundle), notifiedBundles)
    assertEquals(1, notifiedErrors.size)
    assertTrue(notifiedErrors.single() is RuntimeException)
    assertEquals(listOf(RecoveringActivity.firstBundle!!.absolutePath, RecoveringActivity.secondBundle!!.absolutePath), ShadowTestJSRuntime.evaluatedFiles)
    assertEquals(2, RecoveringActivity.releaseCalls.get())
    assertFalse(activity.isFinishing)
    assertSame(session.runtime, ShadowTestJSRuntime.lastInstance)
    assertTrue(ShadowTestJSRuntime.closedInstances.dropLast(1).all { it })
    assertFalse(ShadowTestJSRuntime.closedInstances.last())
    assertNull(session.window)

    controller.destroy()
  }
}

@Implements(JSRuntime::class)
class ShadowTestJSRuntime {
  private var closed = false

  @Implementation
  protected fun __constructor__(context: android.content.Context) {
    lastInstance = this
    closedInstances += false
  }

  @Implementation
  protected fun evaluateFile(path: String, sourceURL: String): String {
    evaluatedFiles += path
    failuresByPath[path]?.let { throw it }
    return "ok"
  }

  @Implementation
  protected fun evaluateAsset(assets: AssetManager, name: String): String {
    error("asset path should not be used in this test")
  }

  @Implementation
  protected fun setActive(active: Boolean) = Unit

  @Implementation
  protected fun handleMemoryPressure() = Unit

  @Implementation
  protected fun close() {
    if (!closed) {
      closed = true
      closedInstances[closedInstances.lastIndex] = true
    }
  }

  companion object {
    val evaluatedFiles = mutableListOf<String>()
    val failuresByPath = linkedMapOf<String, RuntimeException>()
    val closedInstances = mutableListOf<Boolean>()
    var lastInstance: ShadowTestJSRuntime? = null

    fun reset() {
      evaluatedFiles.clear()
      failuresByPath.clear()
      closedInstances.clear()
      lastInstance = null
      RecoveringActivity.releaseCalls.set(0)
      RecoveringActivity.firstBundle = null
      RecoveringActivity.secondBundle = null
    }
  }
}
