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

// Review test: compiles on base and head (does not reference placesChildrenFromFrames).
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ViewStateLayoutPassReviewTest {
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

  private fun mount(parent: NativeView, count: Int): List<HybridView> {
    val children = (0 until count).map { createView() }
    children.forEach { parent.nativeState.appendChild(it) }
    root.addView(parent.nativeState.view)
    parent.nativeState.setFrame(Frame(0.0, 0.0, 200.0, 200.0))
    children.forEachIndexed { i, c -> c.setFrame(Frame(0.0, i * 50.0, 100.0, 40.0)) }
    idle()
    children.forEach { assertFalse("initial pass should settle", it.nativeState.view.isLayoutRequested) }
    assertFalse("parent initial pass should settle", parent.nativeState.view.isLayoutRequested)
    return children
  }

  private fun px(state: ViewState, v: Double) = (v * state.density).roundToInt()

  @Test fun maskedMaskChildResizeSkipsLayoutPass() {
    val parent = HybridMaskedView.constructor()
    val child = mount(parent, 1)[0]
    child.setFrame(Frame(0.0, 0.0, 120.0, 40.0))
    assertFalse("child isLayoutRequested", child.nativeState.view.isLayoutRequested)
    assertFalse("parent isLayoutRequested", parent.nativeState.view.isLayoutRequested)
  }

  @Test fun maskedContentChildMoveSkipsLayoutPass() {
    val parent = HybridMaskedView.constructor()
    val content = mount(parent, 2)[1]
    content.setFrame(Frame(30.0, 50.0, 100.0, 40.0))
    assertFalse("content child isLayoutRequested", content.nativeState.view.isLayoutRequested)
  }

  @Test fun sharedElementChildResizeSkipsLayoutPass() {
    val parent = HybridNavigationSharedElement.constructor()
    val child = mount(parent, 1)[0]
    child.setFrame(Frame(0.0, 0.0, 120.0, 60.0))
    assertFalse("child isLayoutRequested", child.nativeState.view.isLayoutRequested)
  }

  @Test fun maskedContentChildBoundsCorrectWithoutAndAfterFullPass() {
    val parent = HybridMaskedView.constructor()
    val content = mount(parent, 2)[1]
    content.setFrame(Frame(30.0, 50.0, 120.0, 44.0))
    val s = content.nativeState
    val v = s.view
    assertEquals("left immediately", px(s, 30.0), v.left)
    assertEquals("top immediately", px(s, 50.0), v.top)
    assertEquals("width immediately", px(s, 120.0), v.width)
    assertEquals("height immediately", px(s, 44.0), v.height)
    idle()
    parent.nativeState.view.requestLayout()
    idle()
    assertEquals("left after full pass", px(s, 30.0), v.left)
    assertEquals("width after full pass", px(s, 120.0), v.width)
    assertEquals("measuredWidth after full pass", px(s, 120.0), v.measuredWidth)
    assertEquals("height after full pass", px(s, 44.0), v.height)
  }

  @Test fun defaultSubclassStillRequestsLayoutPass() {
    class CustomGroup(context: Context) : NitroViewGroup(context)
    val child = mount(createView(CustomGroup(activity)), 1)[0]
    child.setFrame(Frame(0.0, 0.0, 120.0, 40.0))
    assertTrue(child.nativeState.view.isLayoutRequested)
  }

  @Test fun frameLayoutHostStillRequestsLayoutPass() {
    val host = FrameLayout(activity)
    val child = createView()
    host.addView(child.nativeState.view)
    root.addView(host)
    child.setFrame(Frame(0.0, 0.0, 100.0, 40.0))
    idle()
    assertFalse(child.nativeState.view.isLayoutRequested)
    child.setFrame(Frame(0.0, 0.0, 120.0, 40.0))
    assertTrue(child.nativeState.view.isLayoutRequested)
  }

  @Test fun plainGroupSkipsLayoutPass() {
    val child = mount(createView(), 1)[0]
    child.setFrame(Frame(0.0, 0.0, 120.0, 40.0))
    assertFalse(child.nativeState.view.isLayoutRequested)
  }
}
