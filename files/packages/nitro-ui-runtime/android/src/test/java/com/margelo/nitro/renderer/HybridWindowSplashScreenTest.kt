package com.margelo.nitro.renderer

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import java.lang.reflect.Field
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.robolectric.Robolectric

class HybridWindowSplashScreenTest {
  private val context: Context
    get() = ApplicationProvider.getApplicationContext()

  @Test
  fun ignoresDescendantLayoutRequestWhenRootIsSettled() {
    val root = FrameLayout(context)
    val parent = FrameLayout(context)
    val child = View(context)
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
    val root = FrameLayout(context)
    layout(root)
    root.requestLayout()

    val window = newWindow(root)

    assertTrue(window.shouldKeepSplashScreen())
  }

  @Test
  fun keepsSplashForPendingNitroLayout() {
    val root = FrameLayout(context)
    val nitro = PendingNitroViewGroup(context)
    root.addView(nitro)
    layout(root)
    nitro.hasPendingLayout = true

    val window = newWindow(root)

    assertTrue(window.shouldKeepSplashScreen())
  }

  private fun newWindow(root: View): HybridWindow {
    val activity = Robolectric.buildActivity(AndroidActivity::class.java).setup().get()
    setStatic(AndroidHost::class.java, "activity", activity)
    val container = FrameLayout(activity)
    container.id = View.generateViewId()
    activity.setContentView(container)
    setStatic(AndroidHost::class.java, "rootContainer", container)

    val scene = HybridWindowScene.constructor()
    val controller = FakeHybridViewController(root)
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

  private fun setStatic(type: Class<*>, name: String, value: Any?) {
    val field = type.getDeclaredField(name)
    field.isAccessible = true
    field.set(null, value)
  }

  private class PendingNitroViewGroup(context: Context) : NitroViewGroup(context) {
    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) = Unit
  }
}
