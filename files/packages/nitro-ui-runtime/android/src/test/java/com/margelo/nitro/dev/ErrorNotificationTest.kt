package com.margelo.nitro.dev

import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.PopupWindow
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.fragment.app.FragmentActivity
import com.google.android.material.bottomnavigation.BottomNavigationView
import java.lang.reflect.Modifier
import java.time.Duration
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

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
@LooperMode(LooperMode.Mode.PAUSED)
class ErrorNotificationTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private lateinit var root: FrameLayout
  private val barHeight = 200

  @Before fun setUp() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    root = FrameLayout(activity)
    activity.setContentView(root)
    settle()
  }

  @After fun tearDown() {
    ErrorNotification.hide()
    controller.pause()
    controller.stop()
    controller.destroy()
  }

  private fun settle() {
    val looper = shadowOf(Looper.getMainLooper())
    repeat(10) { looper.idleFor(Duration.ofMillis(16)) }
  }

  private fun addBar(): BottomNavigationView {
    val bar = BottomNavigationView(activity)
    bar.menu.add(0, 0, 0, "One")
    bar.menu.add(0, 1, 1, "Two")
    root.addView(bar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, barHeight, Gravity.BOTTOM))
    settle()
    return bar
  }

  private fun showPill() {
    ErrorNotification.show(activity, 1, 2) {}
    settle()
  }

  private fun popupY(): Int {
    val field = ErrorNotification::class.java.getDeclaredField("popup")
    field.isAccessible = true
    val owner: Any? = if (Modifier.isStatic(field.modifiers)) null else ErrorNotification
    val popup = field.get(owner) as PopupWindow? ?: error("No popup was created")
    assertTrue("The popup must be showing", popup.isShowing)
    val params = popup.contentView.rootView.layoutParams as WindowManager.LayoutParams
    return params.y
  }

  private fun margin() = DevStyle(activity).px(12f)

  private fun systemBottom(): Int {
    val decor = activity.window.decorView
    return ViewCompat.getRootWindowInsets(decor)?.getInsets(WindowInsetsCompat.Type.systemBars())?.bottom ?: 0
  }

  private fun coverage(bar: View): Int {
    val decor = activity.window.decorView
    val decorLoc = IntArray(2)
    decor.getLocationInWindow(decorLoc)
    val loc = IntArray(2)
    bar.getLocationInWindow(loc)
    return decorLoc[1] + decor.height - loc[1]
  }

  @Test fun barShownBeforePill() {
    val bar = addBar()
    showPill()
    val cover = coverage(bar)
    val expected = maxOf(systemBottom(), cover) + margin()
    println("barShownBeforePill: y=${popupY()} expected=$expected system=${systemBottom()} coverage=$cover decorH=${activity.window.decorView.height} barH=${bar.height}")
    assertTrue("bar must cover the bottom, coverage=$cover", cover >= barHeight)
    assertEquals("pill y offset with a bottom navigation bar", expected, popupY())
  }

  @Test fun noBarUsesSystemInset() {
    showPill()
    println("noBarUsesSystemInset: y=${popupY()} system=${systemBottom()} margin=${margin()}")
    assertEquals("pill y offset without a bar", systemBottom() + margin(), popupY())
  }

  @Test fun barAddedAfterPill() {
    showPill()
    val before = popupY()
    val bar = addBar()
    settle()
    val expected = maxOf(systemBottom(), coverage(bar)) + margin()
    println("barAddedAfterPill: before=$before after=${popupY()} expected=$expected")
    assertEquals("pill y offset after a bar appears", expected, popupY())
  }

  @Test fun barGoneAfterPill() {
    val bar = addBar()
    showPill()
    val raised = popupY()
    bar.visibility = View.GONE
    settle()
    println("barGoneAfterPill: raised=$raised after=${popupY()} expected=${systemBottom() + margin()}")
    assertEquals("pill y offset after the bar is gone", systemBottom() + margin(), popupY())
  }
}
