package com.margelo.nitro.navigation

import android.os.Looper
import android.view.Menu
import android.view.View
import android.view.ViewGroup
import android.widget.Toolbar
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView
import androidx.fragment.app.FragmentManager
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewController
import java.time.Duration
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode
import org.robolectric.shadows.ShadowChoreographer

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class HeaderActionsTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val frameTime = Duration.ofMillis(16)
  private val presses = mutableListOf<String>()
  private lateinit var parent: HybridViewController
  private lateinit var stack: HybridNavigationStack
  private lateinit var root: HybridNavigationScreen
  private lateinit var detail: HybridNavigationScreen

  private fun button(label: String, disabled: Boolean = false): NativeHeaderButton {
    val onPress: Callback<() -> Unit> = Callback.native {
      presses.add(label)
      Unit
    }
    return NativeHeaderButton(label, null, null, disabled, onPress)
  }

  @Before fun mountStack() {
    ShadowChoreographer.setPaused(true)
    ShadowChoreographer.setFrameDelay(frameTime)
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    val host = FragmentContainerView(activity)
    host.id = View.generateViewId()
    activity.setContentView(host)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    parent = HybridViewController()
    stack = HybridNavigationStack.constructor()
    parent.fragment.content = stack.nativeState.view
    val transaction = activity.supportFragmentManager.beginTransaction()
    transaction.add(host.id, parent.fragment)
    transaction.commitNow()
    root = HybridNavigationScreen.constructor()
    detail = HybridNavigationScreen.constructor()
    detail.title = "Detail"
    // Set before the stack mounts, so only the mount path can apply them.
    detail.headerRightItems = arrayOf(button("Clear", disabled = true), button("Favorite"))
    stack.appendChild(root)
    stack.appendChild(detail)
    stack.attachTo(parent)
    advanceFrames(60)
  }

  @After fun unmountStack() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private fun advanceFrames(count: Int) {
    val clock = shadowOf(Looper.getMainLooper())
    repeat(count) { clock.idleFor(frameTime) }
  }

  private fun findToolbar(view: View): Toolbar? {
    if (view is Toolbar) return view
    if (view is ViewGroup) {
      for (i in 0 until view.childCount) {
        val found = findToolbar(view.getChildAt(i))
        if (found != null) return found
      }
    }
    return null
  }

  private fun toolbarOf(screen: HybridNavigationScreen): Toolbar {
    var v: View? = screen.fragment.requireView()
    findToolbar(v!!)?.let { return it }
    while (v != null) {
      if (v is NavigationStackScreenView) return findToolbar(v)!!
      v = v.parent as? View
    }
    error("no toolbar for screen")
  }

  private fun allFragments(manager: FragmentManager): List<Fragment> =
    manager.fragments.flatMap { listOf(it) + allFragments(it.childFragmentManager) }

  private fun titles(menu: Menu) = (0 until menu.size()).map { menu.getItem(it).title.toString() }

  @Test fun pushedScreenShowsButtonsInReadingOrder() {
    val toolbar = toolbarOf(detail)
    assertEquals(View.VISIBLE, toolbar.visibility)
    val menu = toolbar.menu
    assertEquals(listOf("Clear", "Favorite"), titles(menu))
    assertFalse("Clear is disabled", menu.getItem(0).isEnabled)
    assertTrue("Favorite is enabled", menu.getItem(1).isEnabled)
    assertEquals("Favorite", menu.getItem(1).contentDescription.toString())
  }

  @Test fun tappingActionViewCallsOnPressAndDisabledItemDoesNot() {
    val toolbar = toolbarOf(detail)
    val found = ArrayList<View>()
    toolbar.findViewsWithText(found, "Favorite", View.FIND_VIEWS_WITH_TEXT or View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION)
    val view = found.firstOrNull { it.isShown }
    assertNotNull("Favorite has a visible action view, found=" + found.map { it.javaClass.simpleName }, view)
    view!!.performClick()
    advanceFrames(2)
    assertEquals(listOf("Favorite"), presses)
    // The first item with id NONE is the disabled Clear button.
    val handled = toolbar.menu.performIdentifierAction(Menu.NONE, 0)
    advanceFrames(2)
    assertFalse("disabled item must not be performed", handled)
    assertEquals(listOf("Favorite"), presses)
  }

  @Test fun newArrayReplacesButtonsAndTitleChangeKeepsThem() {
    detail.headerRightItems = arrayOf(button("Clear"), button("Favorite"))
    advanceFrames(2)
    val menu = toolbarOf(detail).menu
    assertEquals(listOf("Clear", "Favorite"), titles(menu))
    assertTrue("Clear is enabled after update", menu.getItem(0).isEnabled)
    val first = menu.getItem(0)
    detail.title = "Renamed"
    advanceFrames(2)
    assertSame("title change keeps menu items", first, toolbarOf(detail).menu.getItem(0))
    assertTrue(toolbarOf(detail).menu.performIdentifierAction(Menu.NONE, 0))
    advanceFrames(2)
    assertEquals(listOf("Clear"), presses)
    detail.headerRightItems = emptyArray()
    advanceFrames(2)
    assertEquals(0, toolbarOf(detail).menu.size())
  }

  @Test fun modalSheetShowsAndUpdatesButtons() {
    val modal = HybridNavigationScreen.constructor()
    modal.presentation = ScreenPresentation.MODAL
    modal.headerRightItems = arrayOf(button("Done"))
    stack.appendChild(modal)
    advanceFrames(60)
    val sheets = allFragments(activity.supportFragmentManager).filterIsInstance<ModalSheet>()
    assertEquals("one modal sheet", 1, sheets.size)
    val sheetToolbar = (sheets.single().requireView() as ViewGroup).getChildAt(1) as Toolbar
    assertEquals(listOf("Done"), titles(sheetToolbar.menu))
    assertTrue(sheetToolbar.menu.performIdentifierAction(Menu.NONE, 0))
    advanceFrames(2)
    assertEquals(listOf("Done"), presses)
    modal.headerRightItems = arrayOf(button("Save"), button("Done"))
    advanceFrames(2)
    assertEquals(listOf("Save", "Done"), titles(sheetToolbar.menu))
  }
}
