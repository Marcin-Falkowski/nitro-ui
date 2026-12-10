package com.margelo.nitro.renderer

import android.os.Looper
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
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

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class ParentFrameScrollRangeTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private val rowHeight = 150.0
  private val width = 300.0
  private val viewport = 300.0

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

  private fun group() = HybridView(ViewState(NitroViewGroup(activity)))

  private fun settle() {
    val looper = shadowOf(Looper.getMainLooper())
    repeat(6) { looper.idleFor(Duration.ofMillis(50)) }
  }

  @Test fun rowsAddedWhileTheParentGetsANewFrameExtendTheScrollRange() {
    val screen = group()
    val outer = group()
    val scroll = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    screen.appendChild(outer)
    outer.appendChild(scroll)
    scroll.appendChild(content)
    val rows = mutableListOf<HybridView>()
    fun addRows(count: Int) = repeat(count) {
      val row = group()
      content.appendChild(row)
      rows += row
    }
    addRows(3)
    root.addView(screen.nativeState.view)
    screen.setFrame(Frame(0.0, 0.0, 400.0, 800.0))
    outer.setFrame(Frame(0.0, 0.0, width, viewport))
    scroll.setFrame(Frame(0.0, 0.0, width, viewport))
    content.setFrame(Frame(0.0, 0.0, width, rows.size * rowHeight))
    rows.forEachIndexed { i, row -> row.setFrame(Frame(0.0, i * rowHeight, width, rowHeight)) }
    settle()

    val sv = scroll.nativeState.view as NitroScrollView
    val density = scroll.nativeState.density
    fun px(points: Double) = (points * density).roundToInt()
    val scroller = sv.getChildAt(0)
    val contentView = content.nativeState.view
    fun maxScroll(): Int {
      sv.scrollTo(0, 1_000_000)
      val y = sv.scrollY
      sv.scrollTo(0, 0)
      return y
    }
    fun report(label: String) = println(
      "RESULT $label rows=${rows.size} density=$density scrollerHeight=${scroller.height} " +
        "contentHeight=${contentView.height} maxScroll=${maxScroll()} " +
        "pending(sv=${sv.isLayoutRequested} scroller=${scroller.isLayoutRequested} content=${contentView.isLayoutRequested})"
    )
    report("mount")
    assertEquals("scroller height after mount", px(3 * rowHeight), scroller.height)

    // One update: rows are added and the outer view moves, while the scroll view keeps its frame.
    val updates = listOf(20.0, 0.0)
    for (y in updates) {
      addRows(3)
      outer.setFrame(Frame(0.0, y, width, viewport))
      scroll.setFrame(Frame(0.0, 0.0, width, viewport))
      content.setFrame(Frame(0.0, 0.0, width, rows.size * rowHeight))
      rows.forEachIndexed { i, row -> row.setFrame(Frame(0.0, i * rowHeight, width, rowHeight)) }
      settle()
      report("update outerY=$y")
      assertEquals("scroller height with ${rows.size} rows", px(rows.size * rowHeight), scroller.height)
      assertEquals("max scroll with ${rows.size} rows", px(rows.size * rowHeight) - px(viewport), maxScroll())
    }
  }
}
