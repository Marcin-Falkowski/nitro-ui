package com.margelo.nitro.renderer

import android.view.View
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HybridWindowSplashScreenTest {
  private lateinit var activity: FragmentActivity
  private lateinit var host: FrameLayout

  @Before
  fun attachHost() {
    activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    host = FrameLayout(activity)
    host.id = View.generateViewId()
    activity.setContentView(host)
    AndroidHost.attach(activity) {}
  }

  @After
  fun detachHost() {
    AndroidHost.detach(activity, preserve = false)
  }

  @Test
  fun ignoresDescendantLayoutRequestWhenRootIsSettled() {
    val root = FrameLayout(activity)
    val parent = FrameLayout(activity)
    val child = View(activity)
    parent.addView(child)
    root.addView(parent)
    layout(root)

    child.requestLayout()
    clearLayoutRequest(root)
    clearLayoutRequest(parent)

    val window = newWindow(root)

    assertFalse(window.shouldKeepSplashScreen())
  }

  @Test
  fun keepsSplashWhenRootLayoutIsRequested() {
    val root = FrameLayout(activity)
    layout(root)
    root.requestLayout()

    val window = newWindow(root)

    assertTrue(window.shouldKeepSplashScreen())
  }

  @Test
  fun keepsSplashForPendingNitroLayout() {
    val root = FrameLayout(activity)
    val nitro = PendingNitroViewGroup(activity)
    root.addView(nitro)
    layout(root)
    nitro.hasPendingLayout = true

    val window = newWindow(root)

    assertTrue(window.shouldKeepSplashScreen())
  }

  @Test
  fun ignoresLayoutRequestOnGoneRoot() {
    val root = FrameLayout(activity)
    layout(root)
    root.visibility = View.GONE
    root.requestLayout()

    val window = newWindow(root)

    assertFalse(window.shouldKeepSplashScreen())
  }

  private fun newWindow(root: View): HybridWindow {
    val scene = HybridWindowScene.constructor()
    val controller = HybridViewController()
    controller.fragment.content = root
    return HybridWindow.constructor(scene, controller) as HybridWindow
  }

  private fun layout(root: View) {
    root.measure(
      View.MeasureSpec.makeMeasureSpec(100, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(100, View.MeasureSpec.EXACTLY),
    )
    root.layout(0, 0, 100, 100)
  }

  private fun clearLayoutRequest(view: View) {
    val method = View::class.java.getDeclaredMethod("clearPrivateFlags", Int::class.javaPrimitiveType)
    method.isAccessible = true
    val field = View::class.java.getDeclaredField("PFLAG_FORCE_LAYOUT")
    field.isAccessible = true
    val forceLayout = field.getInt(null)
    method.invoke(view, forceLayout)
  }

  private class PendingNitroViewGroup(activity: FragmentActivity) : NitroViewGroup(activity) {
    var hasPendingLayout = false
    override val hasPendingLayout: Boolean get() = hasPendingLayout
    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit
  }
}
