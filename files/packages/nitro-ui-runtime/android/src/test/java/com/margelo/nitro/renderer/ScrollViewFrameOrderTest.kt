package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.TextView
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import java.io.File
import java.time.Duration
import kotlin.math.roundToInt
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

fun frameOrderProgress(msg: String) {
  try { File("/tmp/frameorder-progress.log").appendText("${System.currentTimeMillis()} $msg\n") } catch (_: Throwable) {}
}

class CountingText(context: Context) : TextView(context) {
  var measures = 0
  var zeroWidthMeasures = 0
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    measures++
    val w = MeasureSpec.getSize(widthMeasureSpec)
    if (measures <= 8) frameOrderProgress("text onMeasure #$measures width=$w mode=${MeasureSpec.getMode(widthMeasureSpec)}")
    if (MeasureSpec.getMode(widthMeasureSpec) == MeasureSpec.EXACTLY && w == 0) {
      // Count it and skip the text layout, so a slow layout at width 0 cannot hang the test.
      zeroWidthMeasures++
      setMeasuredDimension(0, MeasureSpec.getSize(heightMeasureSpec))
      return
    }
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ScrollViewFrameOrderTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)

  @Before fun attachHost() {
    frameOrderProgress("before setup")
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(root)
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    frameOrderProgress("setup done")
  }

  @After fun detachHost() {
    frameOrderProgress("teardown")
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
    frameOrderProgress("teardown done")
  }

  private fun idle() = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(200))

  private fun container() = HybridView(ViewState(NitroViewGroup(activity)))

  @Test fun textBelowAScrollViewIsNotMeasuredAtZeroWidth() {
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scroll.appendChild(content)
    root.addView(scroll.nativeState.view)
    val text = CountingText(activity)
    text.text = "The quick brown fox jumps over the lazy dog. ".repeat(3)
    val textState = ViewState(text)
    text.tag = textState
    (content.nativeState.view as ViewGroup).addView(text)
    val density = scroll.nativeState.density

    frameOrderProgress("T1 scroll.setFrame")
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    val afterScroll = text.zeroWidthMeasures
    frameOrderProgress("T1 content.setFrame afterScroll=$afterScroll")
    content.setFrame(Frame(0.0, 0.0, 300.0, 3000.0))
    val afterContent = text.zeroWidthMeasures
    textState.layoutFrame = Frame(0.0, 0.0, 300.0, 3000.0)
    frameOrderProgress("T1 idle afterContent=$afterContent")
    idle()
    frameOrderProgress("T1 idle done")
    val line = "FRAMEORDER zeroWidth afterScroll=$afterScroll afterContent=$afterContent final=${text.zeroWidthMeasures} measures=${text.measures} width=${text.width} expected=${(300 * density).roundToInt()}"
    println(line)
    frameOrderProgress(line)
    assertEquals("zero-width measures during the scroll view's setFrame", 0, afterScroll)
    assertEquals("zero-width measures overall", 0, text.zeroWidthMeasures)
    assertEquals("text width after traversal", (300 * density).roundToInt(), text.width)
  }

  @Test fun scrollRangeFollowsRowsAddedWhileTheParentGetsANewFrame() {
    val outer = container()
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    val row1 = container()
    root.addView(outer.nativeState.view)
    outer.appendChild(scroll)
    scroll.appendChild(content)
    content.appendChild(row1)
    frameOrderProgress("T2 initial frames")
    outer.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 380.0))
    content.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    row1.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    frameOrderProgress("T2 initial idle")
    idle()
    val density = scroll.nativeState.density
    val scrollView = scroll.nativeState.view as ViewGroup
    val scroller = scrollView.getChildAt(0)
    val initial = "FRAMEORDER initial scrollerHeight=${scroller.height} contentHeight=${content.nativeState.view.height}"
    println(initial)
    frameOrderProgress(initial)

    val row2 = container()
    content.appendChild(row2)
    frameOrderProgress("T2 update frames")
    outer.setFrame(Frame(0.0, 0.0, 300.0, 420.0))
    scroll.setFrame(Frame(0.0, 0.0, 300.0, 380.0))
    content.setFrame(Frame(0.0, 0.0, 300.0, 800.0))
    row1.setFrame(Frame(0.0, 0.0, 300.0, 400.0))
    row2.setFrame(Frame(0.0, 400.0, 300.0, 400.0))
    frameOrderProgress("T2 update idle")
    idle()
    scrollView.scrollTo(0, 100000)
    val after = "FRAMEORDER after scrollerHeight=${scroller.height} contentHeight=${content.nativeState.view.height} scrollY=${scrollView.scrollY} expectedMax=${(800 * density).roundToInt() - (380 * density).roundToInt()} pending scroll=${scrollView.isLayoutRequested} scroller=${scroller.isLayoutRequested} content=${content.nativeState.view.isLayoutRequested}"
    println(after)
    frameOrderProgress(after)
    assertEquals("inner scroller height", (800 * density).roundToInt(), scroller.height)
    assertEquals("max scroll offset", (800 * density).roundToInt() - (380 * density).roundToInt(), scrollView.scrollY)
  }
}
