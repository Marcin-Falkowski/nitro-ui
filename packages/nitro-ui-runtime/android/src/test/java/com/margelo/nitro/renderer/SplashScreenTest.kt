package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.View
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import java.time.Duration
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

// A view that always has layout work pending, like a descendant that never settles.
private class DirtyGroup(context: Context) : NitroViewGroup(context) {
  override val hasPendingLayout: Boolean get() = true
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class SplashScreenTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private lateinit var viewController: HybridViewController
  private lateinit var window: HybridWindow

  @Before fun mountWindow() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    val host = FragmentContainerView(activity)
    host.id = View.generateViewId()
    activity.setContentView(host)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    viewController = HybridViewController()
    window = HybridWindow.constructor(HybridWindowScene(), viewController)
    window.makeKeyAndVisible()
    shadowOf(Looper.getMainLooper()).idle()
  }

  @After fun unmountWindow() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private fun advance(millis: Long) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(millis))

  private fun addDirtyDescendant() = viewController.rootState.appendChild(HybridView(ViewState(DirtyGroup(activity))))

  @Test fun explicitHoldKeepsTheSplashScreen() {
    window.showSplashScreen("launch_screen")
    addDirtyDescendant()
    advance(2000)
    assertTrue(window.shouldKeepSplashScreen())
  }

  @Test fun settledTreeReleasesRightAfterHide() {
    window.showSplashScreen("launch_screen")
    window.hideSplashScreen()
    assertFalse(window.shouldKeepSplashScreen())
  }

  @Test fun descendantRetainingALayoutRequestStopsHoldingAfterTheWait() {
    window.showSplashScreen("launch_screen")
    addDirtyDescendant()
    window.hideSplashScreen()
    assertTrue(window.shouldKeepSplashScreen())
    advance(600)
    assertFalse(window.shouldKeepSplashScreen())
  }

  @Test fun repeatedHidesDoNotExtendTheWait() {
    window.showSplashScreen("launch_screen")
    addDirtyDescendant()
    window.hideSplashScreen()
    advance(300)
    window.hideSplashScreen()
    advance(300)
    assertFalse(window.shouldKeepSplashScreen())
  }

  @Test fun noExplicitHoldStillGetsBoundedRelease() {
    addDirtyDescendant()
    assertTrue(window.shouldKeepSplashScreen())
    advance(600)
    assertFalse(window.shouldKeepSplashScreen())
  }
}
