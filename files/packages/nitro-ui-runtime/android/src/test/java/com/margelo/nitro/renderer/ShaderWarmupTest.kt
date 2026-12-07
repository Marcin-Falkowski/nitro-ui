package com.margelo.nitro.renderer

import android.os.Build
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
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
@Config(sdk = [34])
class ShaderWarmupTest {
  private fun startedFlag(): AtomicBoolean {
    val field = ShaderWarmup::class.java.getDeclaredField("started")
    field.isAccessible = true
    return field.get(ShaderWarmup) as AtomicBoolean
  }

  @After
  fun resetStarted() {
    startedFlag().set(false)
  }

  @Test
  fun secondStartInSameProcessIsSkippedForever() {
    val activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    val first = FrameLayout(activity)
    activity.setContentView(first)

    assertFalse(startedFlag().get())
    ShaderWarmup.start(first)
    assertTrue(startedFlag().get())

    val second = FrameLayout(activity)
    activity.setContentView(second)
    ShaderWarmup.start(second)

    assertTrue(
      "Warm-up remains permanently marked started after the first Activity, so later starts in the same process are skipped.",
      startedFlag().get(),
    )
  }
}
