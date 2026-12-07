package com.margelo.nitroui.runtime

import android.os.Build
import android.os.Bundle
import android.view.View
import androidx.fragment.app.FragmentContainerView
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class NitroActivityWarmupTest {
  @Test fun activityCreatesAndLaysOutContainer() {
    val controller = Robolectric.buildActivity(TestNitroActivity::class.java).setup()
    val activity = controller.get()
    val root = activity.findViewById<View>(android.R.id.content)
    val child = (root as? android.view.ViewGroup)?.getChildAt(0)
    assertNotNull(child)
    assertTrue(child is FragmentContainerView)
    assertTrue(child!!.id != View.NO_ID)
  }

  @Test fun setupCompletesOnSupportedSdk() {
    val controller = Robolectric.buildActivity(TestNitroActivity::class.java).setup()
    val activity = controller.get()
    assertEquals(Build.VERSION_CODES.UPSIDE_DOWN_CAKE, Build.VERSION.SDK_INT)
    assertEquals(1, (activity.findViewById<View>(android.R.id.content) as android.view.ViewGroup).childCount)
  }
}

open class TestNitroActivity : NitroActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
  }
}
