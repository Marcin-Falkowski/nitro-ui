package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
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

private class DeferredRecordingView(context: Context) : View(context) {
  val widths = mutableListOf<Int>()
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val w = MeasureSpec.getSize(widthMeasureSpec)
    val h = MeasureSpec.getSize(heightMeasureSpec)
    widths += w
    setMeasuredDimension(w, h)
  }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class DeferredChildLayoutTest {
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

  private fun idle() = shadowOf(Looper.getMainLooper()).idle()

  private fun pending(view: View, out: MutableList<String>) {
    if (view.isLayoutRequested) out += view.javaClass.simpleName
    if (view is ViewGroup) for (i in 0 until view.childCount) pending(view.getChildAt(i), out)
  }

  private fun f(w: Double, h: Double) = Frame(0.0, 0.0, w, h)

  @Test fun leafBelowScrollViewIsNotMeasuredAtZeroWidthOnMount() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val rec = DeferredRecordingView(activity)
    val leaf = HybridView(ViewState(rec))
    scroll.appendChild(content)
    content.appendChild(leaf)
    root.addView(scroll.nativeState.view)
    scroll.setFrame(f(300.0, 300.0))
    content.setFrame(f(300.0, 900.0))
    leaf.setFrame(f(300.0, 600.0))
    val beforeIdle = rec.widths.toList()
    idle()
    val d = leaf.nativeState.density
    println("MOUNT widthsBeforeIdle=$beforeIdle widthsAll=${rec.widths} leaf=${rec.width}x${rec.height} density=$d")
    val out = mutableListOf<String>(); pending(scroll.nativeState.view, out)
    println("MOUNT pending=$out")
    assertEquals("leaf measure widths ${rec.widths}", 0, rec.widths.count { it == 0 })
    assertEquals(Math.round(300 * d), rec.width)
    assertEquals(Math.round(600 * d), rec.height)
    assertTrue("pending after idle: $out", out.isEmpty())
  }

  @Test fun resizeBelowScrollViewLeavesNothingPending() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val group = HybridView(ViewState(NitroViewGroup(activity)))
    val rec = DeferredRecordingView(activity)
    val leaf = HybridView(ViewState(rec))
    scroll.appendChild(content)
    content.appendChild(group)
    group.appendChild(leaf)
    root.addView(scroll.nativeState.view)
    scroll.setFrame(f(300.0, 300.0)); content.setFrame(f(300.0, 900.0)); group.setFrame(f(300.0, 700.0)); leaf.setFrame(f(300.0, 600.0))
    idle()
    scroll.setFrame(f(200.0, 300.0)); content.setFrame(f(200.0, 1200.0)); group.setFrame(f(200.0, 1000.0)); leaf.setFrame(f(200.0, 800.0))
    idle()
    val d = leaf.nativeState.density
    val out = mutableListOf<String>(); pending(scroll.nativeState.view, out)
    println("RESIZE widths=${rec.widths} leaf=${rec.width}x${rec.height} group=${group.nativeState.view.width}x${group.nativeState.view.height} pending=$out")
    assertEquals(Math.round(200 * d), rec.width)
    assertEquals(Math.round(800 * d), rec.height)
    assertEquals(Math.round(1000 * d), group.nativeState.view.height)
    assertTrue("pending after idle: $out", out.isEmpty())
  }

  @Test fun nestedScrollViewPicksUpNewContentSize() {
    val outer = HybridScrollView.constructor()
    val outerContent = HybridScrollViewContent.constructor()
    val inner = HybridScrollView.constructor()
    val innerContent = HybridScrollViewContent.constructor()
    outer.appendChild(outerContent)
    outerContent.appendChild(inner)
    inner.appendChild(innerContent)
    root.addView(outer.nativeState.view)
    outer.setFrame(f(300.0, 300.0)); outerContent.setFrame(f(300.0, 900.0)); inner.setFrame(f(300.0, 200.0)); innerContent.setFrame(f(300.0, 400.0))
    idle()
    outer.setFrame(f(300.0, 300.0)); outerContent.setFrame(f(300.0, 1000.0)); inner.setFrame(f(300.0, 200.0)); innerContent.setFrame(f(300.0, 1500.0))
    idle()
    val d = innerContent.nativeState.density
    val innerView = inner.nativeState.view as ViewGroup
    val scroller = innerView.getChildAt(0)
    val out = mutableListOf<String>(); pending(outer.nativeState.view, out)
    println("NESTED innerContent=${innerContent.nativeState.view.height} scroller=${scroller.measuredHeight} canScroll=${innerView.canScrollVertically(1)} pending=$out")
    assertEquals(Math.round(1500 * d), innerContent.nativeState.view.height)
    assertEquals(Math.round(1500 * d), scroller.measuredHeight)
    assertTrue("pending after idle: $out", out.isEmpty())
  }
}
