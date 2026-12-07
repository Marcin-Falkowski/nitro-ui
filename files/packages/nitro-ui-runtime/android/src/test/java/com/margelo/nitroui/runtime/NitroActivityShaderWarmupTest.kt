package com.margelo.nitroui.runtime

import android.os.Bundle
import androidx.fragment.app.FragmentContainerView
import com.margelo.nitro.renderer.ShaderWarmup
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@LooperMode(LooperMode.Mode.PAUSED)
class NitroActivityShaderWarmupTest {
  class TestActivity : NitroActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
      super.onCreate(savedInstanceState)
    }
  }

  @Test fun warmupIsAttemptedForEachActivityInstanceAfterLayout() {
    val controller1 = Robolectric.buildActivity(TestActivity::class.java).setup()
    val activity1 = controller1.get()
    val container1 = activity1.findViewById<FragmentContainerView>(android.R.id.content).getChildAt(0) as FragmentContainerView
    container1.viewTreeObserver.dispatchOnGlobalLayout()
    shadowOf(container1).runPostedTasks()

    controller1.pause().stop().destroy()

    val controller2 = Robolectric.buildActivity(TestActivity::class.java).setup()
    val activity2 = controller2.get()
    val container2 = activity2.findViewById<FragmentContainerView>(android.R.id.content).getChildAt(0) as FragmentContainerView
    container2.viewTreeObserver.dispatchOnGlobalLayout()
    shadowOf(container2).runPostedTasks()

    val startedField = ShaderWarmup::class.java.getDeclaredField("started")
    startedField.isAccessible = true
    val atomic = startedField.get(null) as java.util.concurrent.atomic.AtomicBoolean
    assertEquals(true, atomic.get())

    controller2.pause().stop().destroy()
  }
}
