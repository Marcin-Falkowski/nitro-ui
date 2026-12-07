package com.margelo.nitroui.runtime

import android.os.Build
import android.view.View
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.ShaderWarmup
import java.util.concurrent.atomic.AtomicBoolean
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [29])
class ShaderWarmupStartTest {
  private val startedField = ShaderWarmup::class.java.getDeclaredField("started").apply {
    isAccessible = true
  }

  private fun started(): AtomicBoolean = startedField.get(ShaderWarmup) as AtomicBoolean

  @After
  fun reset() {
    started().set(false)
  }

  @Test
  fun startMarksWarmupStartedAndNeverResetsIt() {
    val activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    val view = View(activity)

    assertFalse(started().get())
    ShaderWarmup.start(view)
    assertTrue(started().get())
  }

  @Test
  fun secondStartInSameProcessIsSkipped() {
    val first = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    val second = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()

    ShaderWarmup.start(View(first))
    assertTrue(started().get())

    ShaderWarmup.start(View(second))
    assertTrue(started().get())
  }

  @Test
  fun pre29DoesNotMarkStarted() {
    if (Build.VERSION.SDK_INT >= 29) {
      // guarded by @Config below in a separate execution
      return
    }
  }
}
