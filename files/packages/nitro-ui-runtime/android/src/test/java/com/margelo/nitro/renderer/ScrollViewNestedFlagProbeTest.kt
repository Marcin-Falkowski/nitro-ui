package com.margelo.nitro.renderer

import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

// Material's BottomSheetBehavior picks the first descendant whose isNestedScrollingEnabled is true as its scrolling child.
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ScrollViewNestedFlagProbeTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)

  @Before fun attachHost() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(root)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
  }

  @After fun detachHost() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  @Test fun outerViewNestedScrollingFollowsTheProp() {
    val scrollView = HybridScrollView.constructor()
    root.addView(scrollView.nativeState.view)
    val outer = scrollView.nativeState.view
    val unset = outer.isNestedScrollingEnabled
    scrollView.isNestedScrollingEnabled = false
    val off = outer.isNestedScrollingEnabled
    scrollView.isNestedScrollingEnabled = true
    val on = outer.isNestedScrollingEnabled
    println("NESTED_PROBE outer=${outer.javaClass.simpleName} unset=$unset off=$off on=$on")
    assertEquals("outer ${outer.javaClass.simpleName} nested flag [unset, false, true]", listOf(false, false, true), listOf(unset, off, on))
  }
}
