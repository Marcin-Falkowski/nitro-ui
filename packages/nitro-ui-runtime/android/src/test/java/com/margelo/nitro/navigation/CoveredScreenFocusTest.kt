package com.margelo.nitro.navigation

import android.view.View
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridTextInput
import com.margelo.nitro.renderer.HybridViewController
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.android.controller.ActivityController
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

// Reproduces margelo/nitro-ui#1076: focus() on a covered screen's TextInput succeeds.
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class CoveredScreenFocusTest {
  private val controller: ActivityController<FragmentActivity> = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private lateinit var stack: HybridNavigationStack
  private lateinit var root: HybridNavigationScreen
  private lateinit var covering: HybridNavigationScreen
  private lateinit var input: HybridTextInput

  @Before fun mountStack() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    val host = FragmentContainerView(activity)
    host.id = View.generateViewId()
    activity.setContentView(host)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)

    val parent = HybridViewController()
    stack = HybridNavigationStack.constructor()
    parent.fragment.content = stack.nativeState.view
    val transaction = activity.supportFragmentManager.beginTransaction()
    transaction.add(host.id, parent.fragment)
    transaction.commitNow()

    root = HybridNavigationScreen.constructor()
    covering = HybridNavigationScreen.constructor()
    input = HybridTextInput.create(multiline = true)
    root.appendChild(input)
    stack.appendChild(root)
    stack.attachTo(parent)
    shadowOf(android.os.Looper.getMainLooper()).idle()
  }

  @After fun unmountStack() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  @Test fun focusWorksOnTheVisibleScreen() {
    assertTrue(input.focus())
  }

  @Test fun focusFailsOnACoveredScreen() {
    stack.appendChild(covering)
    shadowOf(android.os.Looper.getMainLooper()).idle()
    assertFalse("focus() must fail while the screen is covered", input.focus())
    assertFalse(input.isFocused)
  }
}
