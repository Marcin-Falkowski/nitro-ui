package com.margelo.nitro.renderer

import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.widget.FrameLayout
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import java.time.Duration
import org.junit.After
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
class ScrollViewKeyboardDismissModeTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val root = FrameLayout(activity)
  private val viewport = 300.0
  private lateinit var scrollView: HybridScrollView
  private lateinit var nativeView: NitroScrollView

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

  private fun mountShortContent() {
    scrollView = HybridScrollView.constructor()
    val content = HybridScrollViewContent.constructor()
    scrollView.appendChild(content)
    root.addView(scrollView.nativeState.view)
    content.setFrame(Frame(0.0, 0.0, viewport, 100.0))
    scrollView.setFrame(Frame(0.0, 0.0, viewport, viewport))
    nativeView = scrollView.nativeState.view as NitroScrollView
  }

  private fun dispatch(action: Int, x: Float, y: Float, downTime: Long, eventTime: Long): Boolean {
    val density = scrollView.nativeState.density
    val event = MotionEvent.obtain(downTime, eventTime, action, x * density, y * density, 0)
    val handled = nativeView.dispatchTouchEvent(event)
    event.recycle()
    return handled
  }

  @Test fun shortContentBlankSpaceDownIsUnhandledByDefault() {
    mountShortContent()

    val handled = dispatch(MotionEvent.ACTION_DOWN, 200f, 200f, 0L, 0L)

    assertFalse(handled)
  }

  @Test fun shortContentBlankSpaceDownStaysUnhandledWithoutVisibleIme() {
    mountShortContent()
    scrollView.keyboardDismissMode = KeyboardDismissMode.ON_DRAG

    val handled = dispatch(MotionEvent.ACTION_DOWN, 200f, 200f, 0L, 0L)

    assertFalse(handled)
  }

  @Test fun shortContentTapDoesNotScrollWhenOnDragEnabled() {
    mountShortContent()
    scrollView.keyboardDismissMode = KeyboardDismissMode.ON_DRAG
    val down = SystemClock.uptimeMillis()

    assertFalse(dispatch(MotionEvent.ACTION_DOWN, 200f, 200f, down, down))
    assertFalse(dispatch(MotionEvent.ACTION_UP, 200f, 200f, down, down + 16))
    shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16))

    assertFalse(nativeView.canScrollVertically(1))
    assertFalse(nativeView.canScrollVertically(-1))
    assertFalse((ViewCompat.getRootWindowInsets(nativeView)?.isVisible(WindowInsetsCompat.Type.ime()) == true))
  }
}
