package com.margelo.nitroui.runtime

import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.window.SplashScreenView
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [31])
class NitroActivitySplashTransferTest {
  private fun listener(activity: NitroActivity): ViewTreeObserver.OnGlobalLayoutListener? {
    val field = NitroActivity::class.java.getDeclaredField("splashLayoutListener")
    field.isAccessible = true
    @Suppress("UNCHECKED_CAST")
    return field.get(activity) as ViewTreeObserver.OnGlobalLayoutListener?
  }

  private fun watch(activity: NitroActivity) {
    val method = NitroActivity::class.java.getDeclaredMethod("watchSplashTransfer")
    method.isAccessible = true
    method.invoke(activity)
  }

  @Test
  fun watchSplashTransferHidesTransferredSplashAndClearsListener() {
    val controller = Robolectric.buildActivity(NitroActivity::class.java).setup()
    val activity = controller.get()
    val decor = activity.window.decorView as ViewGroup
    val splash = SplashScreenView(ApplicationProvider.getApplicationContext())
    splash.alpha = 1f

    watch(activity)
    val registered = listener(activity)
    assertNotNull(registered)

    decor.addView(splash)
    registered!!.onGlobalLayout()

    assertEquals(0f, splash.alpha, 0f)
    assertNull(listener(activity))
  }

  @Test
  fun onStopClearsOutstandingWatcher() {
    val controller = Robolectric.buildActivity(NitroActivity::class.java).setup()
    val activity = controller.get()

    watch(activity)
    assertNotNull(listener(activity))

    controller.stop()

    assertNull(listener(activity))
  }
}
