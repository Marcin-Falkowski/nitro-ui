package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.HybridNavigationSharedElement
import com.margelo.nitro.navigation.ShadowLayoutNode
import kotlin.math.roundToInt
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
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ViewStateLayoutPassProbeTest {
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

  private fun createView(group: NitroViewGroup = NitroViewGroup(activity)): HybridView = HybridView(ViewState(group))

  private fun idle() = shadowOf(Looper.getMainLooper()).idle()

  private fun mount(parent: NativeView): HybridView {
    val child = createView()
    parent.nativeState.appendChild(child)
    root.addView(parent.nativeState.view)
    parent.nativeState.setFrame(Frame(0.0, 0.0, 200.0, 200.0))
    child.setFrame(Frame(0.0, 0.0, 100.0, 40.0))
    idle()
    assertFalse("initial layout should settle", child.nativeState.view.isLayoutRequested)
    return child
  }

  private fun px(child: HybridView, v: Double) = (v * child.nativeState.density).roundToInt()

  private fun assertBounds(child: HybridView, x: Double, y: Double, w: Double, h: Double) {
    val view = child.nativeState.view
    assertEquals("left", px(child, x), view.left)
    assertEquals("top", px(child, y), view.top)
    assertEquals("width", px(child, w), view.width)
    assertEquals("height", px(child, h), view.height)
    assertEquals("measuredWidth", px(child, w), view.measuredWidth)
  }

  @Test fun maskedViewChildMoveSkipsLayoutPass() {
    val child = mount(HybridMaskedView.constructor())
    child.setFrame(Frame(10.0, 5.0, 100.0, 40.0))
    assertFalse("MaskedView child move requested layout", child.nativeState.view.isLayoutRequested)
    assertBounds(child, 10.0, 5.0, 100.0, 40.0)
  }

  @Test fun sharedElementChildMoveSkipsLayoutPass() {
    val child = mount(HybridNavigationSharedElement.constructor())
    child.setFrame(Frame(10.0, 5.0, 100.0, 40.0))
    assertFalse("SharedElement child move requested layout", child.nativeState.view.isLayoutRequested)
    assertBounds(child, 10.0, 5.0, 100.0, 40.0)
  }

  @Test fun maskedViewChildResizeBoundsSurviveLaterPass() {
    val parent = HybridMaskedView.constructor()
    val child = mount(parent)
    child.setFrame(Frame(3.0, 4.0, 120.0, 50.0))
    assertFalse("MaskedView child resize requested layout", child.nativeState.view.isLayoutRequested)
    assertBounds(child, 3.0, 4.0, 120.0, 50.0)
    // Force a later full traversal; parent onLayout must agree with the directly applied frame.
    parent.nativeState.view.requestLayout()
    idle()
    assertBounds(child, 3.0, 4.0, 120.0, 50.0)
  }

  @Test fun maskedViewKeepsPendingDescendantPass() {
    val parent = HybridMaskedView.constructor()
    val child = createView()
    val grand = createView()
    parent.nativeState.appendChild(child)
    child.nativeState.appendChild(grand)
    root.addView(parent.nativeState.view)
    parent.nativeState.setFrame(Frame(0.0, 0.0, 200.0, 200.0))
    child.setFrame(Frame(0.0, 0.0, 100.0, 40.0))
    grand.setFrame(Frame(0.0, 0.0, 50.0, 20.0))
    idle()
    assertFalse(child.nativeState.view.isLayoutRequested)
    grand.nativeState.view.requestLayout()
    child.setFrame(Frame(0.0, 0.0, 120.0, 40.0))
    assertTrue("pending descendant pass was dropped", child.nativeState.view.isLayoutRequested)
    idle()
    assertFalse(grand.nativeState.view.isLayoutRequested)
  }

  @Test fun defaultSubclassChildMoveRequestsLayoutPass() {
    class CustomLayoutGroup(context: Context) : NitroViewGroup(context)
    val child = mount(createView(CustomLayoutGroup(activity)))
    child.setFrame(Frame(10.0, 5.0, 100.0, 40.0))
    assertTrue("default subclass should still request layout", child.nativeState.view.isLayoutRequested)
  }

  @Test fun plainGroupChildMoveSkipsLayoutPass() {
    val child = mount(createView())
    child.setFrame(Frame(10.0, 5.0, 100.0, 40.0))
    assertFalse(child.nativeState.view.isLayoutRequested)
  }

  @Test fun nativeHostChildMoveRequestsLayoutPass() {
    val host = FrameLayout(activity)
    val child = createView()
    host.addView(child.nativeState.view)
    root.addView(host)
    child.setFrame(Frame(0.0, 0.0, 100.0, 40.0))
    idle()
    assertFalse(child.nativeState.view.isLayoutRequested)
    child.setFrame(Frame(10.0, 5.0, 100.0, 40.0))
    assertTrue(child.nativeState.view.isLayoutRequested)
  }
}
