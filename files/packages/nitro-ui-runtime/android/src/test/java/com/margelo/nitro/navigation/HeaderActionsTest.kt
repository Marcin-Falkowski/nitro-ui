package com.margelo.nitro.navigation

import android.os.Looper
import android.view.View
import android.widget.Toolbar
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewController
import com.margelo.nitro.renderer.LayoutNode
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.Implements
import org.robolectric.annotation.LooperMode

// The JVM test uses Android layout directly. Only the native layout engine needs a shadow.
@Implements(LayoutNode::class, isInAndroidSdk = false, callThroughByDefault = false)
class ShadowLayoutNodeForHeaderActions

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNodeForHeaderActions::class])
@LooperMode(LooperMode.Mode.PAUSED)
class HeaderActionsTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private lateinit var stack: HybridNavigationStack
  private lateinit var screen: HybridNavigationScreen
  private lateinit var surface: NavigationStackScreenView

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
    activity.supportFragmentManager.beginTransaction().add(host.id, parent.fragment).commitNow()

    screen = HybridNavigationScreen.constructor()
    screen.title = "Test"
    stack.appendChild(screen)
    stack.attachTo(parent)
    idleMainLooper()

    surface = stack.nativeState.view.getChildAt(0) as NavigationStackScreenView
  }

  @After fun unmountStack() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private fun idleMainLooper() {
    shadowOf(Looper.getMainLooper()).idle()
  }

  private fun button(label: String, disabled: Boolean) = NativeHeaderButton(
    label = label,
    image = null,
    sfSymbol = null,
    disabled = disabled,
    onPress = Callback.native {}
  )

  private fun toolbarMenu(): android.view.Menu {
    val toolbar = sequence {
      for (i in 0 until surface.childCount) yield(surface.getChildAt(i))
    }.filterIsInstance<Toolbar>().first()
    return toolbar.menu
  }

  @Test fun replacingArrayUpdatesDisabledState() {
    screen.headerRightItems = arrayOf(button("Clear", true))
    idleMainLooper()
    assertEquals(1, toolbarMenu().size())
    assertFalse(toolbarMenu().getItem(0).isEnabled)

    screen.headerRightItems = arrayOf(button("Clear", false))
    idleMainLooper()
    assertTrue(toolbarMenu().getItem(0).isEnabled)
  }

  @Test fun mutatingSameArrayReferenceStillUpdatesDisabledState() {
    val buttons = arrayOf(button("Clear", true))
    screen.headerRightItems = buttons
    idleMainLooper()
    assertEquals(1, toolbarMenu().size())
    assertFalse(toolbarMenu().getItem(0).isEnabled)

    buttons[0] = button("Clear", false)
    screen.headerRightItems = buttons
    idleMainLooper()
    assertTrue(toolbarMenu().getItem(0).isEnabled)
  }
}
