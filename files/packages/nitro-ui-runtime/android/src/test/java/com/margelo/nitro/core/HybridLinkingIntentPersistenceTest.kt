package com.margelo.nitro.core

import android.content.Intent
import android.net.Uri
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitroui.runtime.NitroActivity
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@Config(sdk = [34])
class HybridLinkingIntentPersistenceTest {
  @After
  fun tearDown() {
    shadowOf(MainLooper.looper).idle()
  }

  @Test
  fun getInitialUrlTracksAttachedActivityIntentAcrossRecreation() {
    HybridLinking.initialize(ApplicationProvider.getApplicationContext())

    val launchIntent = Intent(Intent.ACTION_VIEW, Uri.parse("nitroui-example://initial"))
    val controller = Robolectric.buildActivity(NitroActivity::class.java, launchIntent).setup()
    val activity = controller.get()

    assertEquals("nitroui-example://initial", HybridLinking.getInitialURL().await())

    activity.onNewIntent(Intent(Intent.ACTION_VIEW, Uri.parse("nitroui-example://next")))
    shadowOf(MainLooper.looper).idle()

    controller.pause().stop().destroy()

    val recreated = Robolectric.buildActivity(NitroActivity::class.java, activity.intent).setup().get()

    assertEquals(
      "nitroui-example://next",
      HybridLinking.getInitialURL().await()
    )

    recreated.finish()
  }
}
