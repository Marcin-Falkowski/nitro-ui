package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import java.time.Duration
import kotlin.math.roundToInt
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
import org.robolectric.annotation.Implements
import org.robolectric.annotation.LooperMode

@Implements(LayoutNode::class, isInAndroidSdk = false, callThroughByDefault = false)
class FrameDeferralLayoutNode

class RecordingView(context: Context) : View(context) {
  val specs = mutableListOf<String>()
  val exactWidths = mutableListOf<Int>()
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    if (MeasureSpec.getMode(widthMeasureSpec) == MeasureSpec.EXACTLY) exactWidths += MeasureSpec.getSize(widthMeasureSpec)
    specs += MeasureSpec.toString(widthMeasureSpec) + "/" + MeasureSpec.toString(heightMeasureSpec)
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [FrameDeferralLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ScrollViewFrameDeferralTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private lateinit var host: HybridView

  @Before fun attachHost() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(root)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    host = group()
    root.addView(host.nativeState.view)
    host.setFrame(Frame(0.0, 0.0, 320.0, 600.0))
    idle()
  }

  @After fun detachHost() {
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private fun idle() = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(200))
  private fun px(points: Double) = (points * activity.resources.displayMetrics.density).roundToInt()
  private fun group() = HybridView(ViewState(NitroViewGroup(activity)))
  private fun leaf(): Pair<HybridView, RecordingView> {
    val view = RecordingView(activity)
    return HybridView(ViewState(view)) to view
  }

  private fun pending(view: View, path: String = view.javaClass.simpleName): List<String> {
    val out = mutableListOf<String>()
    if (view.isLayoutRequested) out += path
    if (view is ViewGroup) for (i in 0 until view.childCount) {
      val child = view.getChildAt(i)
      out += pending(child, path + "/" + child.javaClass.simpleName)
    }
    return out
  }

  @Test fun firstMountDoesNotMeasureContentBelowScrollViewBeforeItsFrame() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val (leaf, recorder) = leaf()
    scroll.appendChild(content)
    content.appendChild(leaf)
    host.appendChild(scroll)
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    val afterScroll = recorder.specs.toList()
    content.setFrame(Frame(0.0, 0.0, 300.0, 900.0))
    val afterContent = recorder.specs.toList()
    leaf.setFrame(Frame(0.0, 0.0, 300.0, 100.0))
    idle()
    println("T1 afterScroll=$afterScroll afterContent=$afterContent all=${recorder.specs}")
    assertTrue("Leaf measured before its own frame: afterScroll=$afterScroll afterContent=$afterContent", afterContent.isEmpty())
    assertTrue("Leaf measured at EXACTLY 0 width: ${recorder.specs}", recorder.exactWidths.none { it == 0 })
    assertEquals(px(300.0), recorder.width)
    assertEquals(emptyList<String>(), pending(root))
  }

  @Test fun scrollRangeFollowsRowsAddedWhileScrollViewResizes() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val (rowA, _) = leaf()
    scroll.appendChild(content)
    content.appendChild(rowA)
    host.appendChild(scroll)
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    content.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    rowA.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    idle()
    val (rowB, recB) = leaf()
    content.appendChild(rowB)
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    content.setFrame(Frame(0.0, 0.0, 300.0, 1200.0))
    rowB.setFrame(Frame(0.0, 300.0, 300.0, 900.0))
    idle()
    val sv = scroll.nativeState.view as ScrollView
    sv.scrollTo(0, 1_000_000)
    idle()
    println("T2 contentH=${content.nativeState.view.height} scrollY=${sv.scrollY} rowB=${recB.width}x${recB.height} pending=${pending(root)}")
    assertEquals(px(1200.0), content.nativeState.view.height)
    assertEquals(px(300.0), recB.width)
    assertEquals("scroll range", px(1200.0) - px(400.0), sv.scrollY)
    assertEquals(emptyList<String>(), pending(root))
  }

  @Test fun nestedScrollViewPicksUpNewContentSize() {
    val outer = HybridScrollView.constructor()
    val outerContent = HybridScrollViewContent.constructor()
    val inner = HybridScrollView.constructor()
    val innerContent = HybridScrollViewContent.constructor()
    val (row, _) = leaf()
    outer.appendChild(outerContent)
    outerContent.appendChild(inner)
    inner.appendChild(innerContent)
    innerContent.appendChild(row)
    host.appendChild(outer)
    outer.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    outerContent.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    inner.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    innerContent.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    row.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    idle()
    outer.setFrame(Frame(0.0, 0.0, 300.0, 500.0))
    outerContent.setFrame(Frame(0.0, 0.0, 300.0, 500.0))
    innerContent.setFrame(Frame(0.0, 0.0, 300.0, 900.0))
    row.setFrame(Frame(0.0, 0.0, 300.0, 900.0))
    idle()
    val sv = inner.nativeState.view as ScrollView
    sv.scrollTo(0, 1_000_000)
    idle()
    println("T3 innerContentH=${innerContent.nativeState.view.height} innerScrollerH=${sv.getChildAt(0).height} scrollY=${sv.scrollY} pending=${pending(root)}")
    assertEquals("inner scroll range", px(900.0) - px(300.0), sv.scrollY)
    assertEquals(emptyList<String>(), pending(root))
  }

  @Test fun requestBelowGroupThatKeepsItsFrameIsMeasured() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val box = group()
    val (leaf, recorder) = leaf()
    scroll.appendChild(content)
    content.appendChild(box)
    box.appendChild(leaf)
    host.appendChild(scroll)
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 300.0))
    content.setFrame(Frame(0.0, 0.0, 300.0, 900.0))
    box.setFrame(Frame(0.0, 0.0, 300.0, 100.0))
    leaf.setFrame(Frame(0.0, 0.0, 300.0, 100.0))
    idle()
    assertEquals(emptyList<String>(), pending(root))
    recorder.specs.clear()
    recorder.requestLayout()
    content.setFrame(Frame(0.0, 0.0, 300.0, 1000.0))
    idle()
    println("T4 leafSpecs=${recorder.specs} pending=${pending(root)}")
    assertEquals("pending after traversal", emptyList<String>(), pending(root))
    assertTrue("leaf with a pending request was never measured again", recorder.specs.isNotEmpty())
  }
}
