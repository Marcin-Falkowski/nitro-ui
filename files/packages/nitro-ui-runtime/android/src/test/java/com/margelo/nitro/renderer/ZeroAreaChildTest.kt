package com.margelo.nitro.renderer

import android.content.Context
import android.os.Looper
import android.view.View
import android.widget.TextView
import androidx.fragment.app.FragmentActivity
import java.time.Duration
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
import org.robolectric.annotation.Implements
import org.robolectric.annotation.LooperMode

// Only the native layout engine needs a shadow, as in PredictiveBackTest.
@Implements(LayoutNode::class, isInAndroidSdk = false, callThroughByDefault = false)
class ZeroAreaLayoutNodeShadow

class MeasureCountingTextView(context: Context) : TextView(context) {
  val measuredWidths = mutableListOf<Int>()
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    measuredWidths.add(View.MeasureSpec.getSize(widthMeasureSpec))
    super.onMeasure(widthMeasureSpec, heightMeasureSpec)
  }
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ZeroAreaLayoutNodeShadow::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ZeroAreaChildTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity get() = controller.get()

  @Before fun start() { controller.setup() }

  @After fun stop() { controller.pause().stop().destroy() }

  private fun bind(view: View): ViewState {
    val state = ViewState(view)
    view.tag = state
    return state
  }

  private fun idle() { shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(100)) }

  @Test fun scrollViewSetFrameDoesNotMeasureUnsizedTextAtWidthZero() {
    val scroll = NitroScrollView(activity)
    val scrollState = bind(scroll)
    val content = NitroViewGroup(activity)
    bind(content)
    val text = MeasureCountingTextView(activity)
    bind(text)
    text.text = "a".repeat(5_000)
    scroll.addView(content)
    content.addView(text)
    scrollState.setFrame(Frame(0.0, 0.0, 320.0, 480.0))
    println("ZERO_AREA scroll: text onMeasure widths=${text.measuredWidths} size=${text.width}x${text.height}")
    assertTrue("Unsized TextView measured at width 0: ${text.measuredWidths}", text.measuredWidths.none { it == 0 })
    assertEquals(0, text.width)
    assertEquals(0, text.height)
  }

  @Test fun zeroAreaChildIsPlacedAtItsFrame() {
    val d = activity.resources.displayMetrics.density
    val parent = NitroViewGroup(activity)
    val parentState = bind(parent)
    val text = MeasureCountingTextView(activity)
    val textState = bind(text)
    parent.addView(text)
    text.text = "hello"
    textState.setFrame(Frame(5.0, 7.0, 100.0, 40.0))
    textState.setFrame(Frame(5.0, 7.0, 0.0, 40.0))
    parentState.setFrame(Frame(0.0, 0.0, 200.0, 200.0))
    val size = (200 * d).roundToInt()
    val spec = View.MeasureSpec.makeMeasureSpec(size, View.MeasureSpec.EXACTLY)
    parent.measure(spec, spec)
    parent.layout(0, 0, size, size)
    println("ZERO_AREA placement: left=${text.left} top=${text.top} size=${text.width}x${text.height}")
    assertEquals((5 * d).roundToInt(), text.left)
    assertEquals((7 * d).roundToInt(), text.top)
    assertEquals(0, text.width)
    assertEquals((40 * d).roundToInt(), text.height)
  }

  private fun relayoutAfterTextChange(wrapperHeight: Double): MeasureCountingTextView {
    val root = NitroViewGroup(activity)
    val rootState = bind(root)
    val wrapper = NitroViewGroup(activity)
    val wrapperState = bind(wrapper)
    val text = MeasureCountingTextView(activity)
    val textState = bind(text)
    root.addView(wrapper)
    wrapper.addView(text)
    activity.setContentView(root)
    text.text = "first"
    rootState.setFrame(Frame(0.0, 0.0, 320.0, 480.0))
    wrapperState.setFrame(Frame(0.0, 10.0, 320.0, wrapperHeight))
    textState.setFrame(Frame(0.0, 0.0, 320.0, 40.0))
    idle()
    text.measuredWidths.clear()
    text.text = "second text, which is longer than the first one"
    idle()
    println("ZERO_AREA wrapperHeight=$wrapperHeight: onMeasure after text change=${text.measuredWidths} isLayoutRequested=${text.isLayoutRequested} layoutText=${text.layout?.text} size=${text.width}x${text.height}")
    return text
  }

  @Test fun textInSizedContainerIsRemeasuredAfterTextChange_control() {
    val text = relayoutAfterTextChange(40.0)
    assertTrue("TextView not remeasured", text.measuredWidths.isNotEmpty())
    assertFalse("TextView left with a pending layout request", text.isLayoutRequested)
  }

  @Test fun textInZeroHeightContainerIsRemeasuredAfterTextChange() {
    val text = relayoutAfterTextChange(0.0)
    assertTrue("TextView not remeasured", text.measuredWidths.isNotEmpty())
    assertFalse("TextView left with a pending layout request", text.isLayoutRequested)
  }
}
