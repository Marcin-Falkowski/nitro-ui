package com.margelo.nitroui.runtime

import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.window.SplashScreenView
import androidx.test.core.app.ApplicationProvider
import java.lang.reflect.Field
import java.lang.reflect.Method
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [31])
class NitroActivitySplashTransferTest {
  private fun listenerField(): Field =
    NitroActivity::class.java.getDeclaredField("splashLayoutListener").apply { isAccessible = true }

  private fun watchMethod(): Method =
    NitroActivity::class.java.getDeclaredMethod("watchSplashTransfer").apply { isAccessible = true }

  private fun stopMethod(): Method =
    NitroActivity::class.java.getDeclaredMethod("stopWatchingSplashTransfer").apply { isAccessible = true }

  private fun newActivity(): NitroActivity = NitroActivity()

  @Test fun watchSplashTransferHidesTransferredSplashAndClearsListener() {
    val activity = newActivity()
    val decor = activity.window.decorView as ViewGroup
    val splash = SplashScreenView(ApplicationProvider.getApplicationContext())
    splash.alpha = 1f

    watchMethod().invoke(activity)
    val listenerAfterRegistration = listenerField().get(activity) as ViewTreeObserver.OnGlobalLayoutListener
    assertNotNull(listenerAfterRegistration)

    decor.addView(splash)
    listenerAfterRegistration.onGlobalLayout()

    assertEquals(0f, splash.alpha, 0f)
    assertNull(listenerField().get(activity))
  }

  @Test fun watchSplashTransferKeepsOneListenerUntilSplashAppears() {
    val activity = newActivity()
    val decor = activity.window.decorView as ViewGroup

    watchMethod().invoke(activity)
    val first = listenerField().get(activity) as ViewTreeObserver.OnGlobalLayoutListener
    watchMethod().invoke(activity)
    val second = listenerField().get(activity) as ViewTreeObserver.OnGlobalLayoutListener

    assertSame(second, listenerField().get(activity))

    val splash = SplashScreenView(ApplicationProvider.getApplicationContext())
    decor.addView(splash)
    first.onGlobalLayout()

    assertEquals(0f, splash.alpha, 0f)
    assertNull(listenerField().get(activity))
  }

  @Test fun onStopClearsOutstandingSplashWatcher() {
    val activity = newActivity()

    watchMethod().invoke(activity)
    assertNotNull(listenerField().get(activity))

    activity.onStop()

    assertNull(listenerField().get(activity))
  }
}
