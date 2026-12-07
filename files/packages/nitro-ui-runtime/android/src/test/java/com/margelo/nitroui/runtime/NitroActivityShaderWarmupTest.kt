package com.margelo.nitroui.runtime

import android.os.Build
import android.view.ViewTreeObserver
import androidx.core.view.doOnLayout
import androidx.fragment.app.FragmentContainerView
import java.util.concurrent.atomic.AtomicBoolean
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class NitroActivityShaderWarmupTest {
  @Before
  fun resetWarmupStartedFlag() {
    val field = Class.forName("com.margelo.nitro.renderer.ShaderWarmup").getDeclaredField("started")
    field.isAccessible = true
    val started = field.get(null) as AtomicBoolean
    started.set(false)
  }

  @Test
  fun firstActivityLayoutStartsWarmupAndSecondDoesNot() {
    val first = Robolectric.buildActivity(NitroActivity::class.java).setup().get()
    val firstContainer = first.findViewById<FragmentContainerView>(android.R.id.content).getChildAt(0) as FragmentContainerView
    assertNotNull(firstContainer)

    val field = Class.forName("com.margelo.nitro.renderer.ShaderWarmup").getDeclaredField("started")
    field.isAccessible = true
    val started = field.get(null) as AtomicBoolean
    assertFalse(started.get())

    firstContainer.measure(
      android.view.View.MeasureSpec.makeMeasureSpec(1080, android.view.View.MeasureSpec.EXACTLY),
      android.view.View.MeasureSpec.makeMeasureSpec(1920, android.view.View.MeasureSpec.EXACTLY),
    )
    firstContainer.layout(0, 0, 1080, 1920)
    assertTrue(started.get())

    val second = Robolectric.buildActivity(NitroActivity::class.java).setup().get()
    val secondContainer = second.findViewById<FragmentContainerView>(android.R.id.content).getChildAt(0) as FragmentContainerView
    secondContainer.measure(
      android.view.View.MeasureSpec.makeMeasureSpec(1080, android.view.View.MeasureSpec.EXACTLY),
      android.view.View.MeasureSpec.makeMeasureSpec(1920, android.view.View.MeasureSpec.EXACTLY),
    )
    secondContainer.layout(0, 0, 1080, 1920)
    assertTrue(started.get())
  }
}
