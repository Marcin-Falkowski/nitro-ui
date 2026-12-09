package com.margelo.nitro.navigation

import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.Toolbar
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.RuntimeResources
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

private fun View.descendants(): Sequence<View> = sequence {
  yield(this@descendants)
  if (this@descendants is ViewGroup) {
    for (index in 0 until childCount) yieldAll(getChildAt(index).descendants())
  }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class HeaderButtonDriverTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()

  @Before fun setUp() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    RuntimeResources.setActive(true)
  }

  @After fun tearDown() {
    controller.pause(); controller.stop(); controller.destroy()
    RuntimeResources.close()
  }

  @Test fun driverLookupFindsAndPressesTheRebuiltButtonEveryTime() {
    val root = FrameLayout(activity)
    val toolbar = Toolbar(activity)
    root.addView(toolbar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 160))
    activity.setContentView(root)
    val actions = HeaderActions(toolbar)
    var presses = 0
    fun buttons(): Array<NativeHeaderButton> {
      val onPress: Callback<() -> Unit> = Callback.native { presses++ }
      return arrayOf(NativeHeaderButton("Add", null, null, false, onPress))
    }
    actions.update(buttons())
    toolbar.title = "0"
    shadowOf(Looper.getMainLooper()).idle()
    for (press in 0 until 24) {
      val found = root.descendants().filterIsInstance<Toolbar>().single { it.isShown }
        .descendants().filter { it.contentDescription == "Add" }.toList()
      println("press=$press matches=${found.map { it.javaClass.name }}")
      assertEquals("Exactly one view should carry the Add description at press $press", 1, found.size)
      assertTrue("performClick should report handled at press $press", found[0].performClick())
      assertEquals(press + 1, presses)
      // React's update: new options replace the buttons and the title.
      actions.update(buttons())
      toolbar.title = "${press + 1}"
      shadowOf(Looper.getMainLooper()).idle()
    }
    assertEquals("24", toolbar.title.toString())
  }
}
