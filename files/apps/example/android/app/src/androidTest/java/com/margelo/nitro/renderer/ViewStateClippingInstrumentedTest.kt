package com.margelo.nitro.renderer

import android.widget.FrameLayout
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class ViewStateClippingInstrumentedTest {
  private val context get() = InstrumentationRegistry.getInstrumentation().targetContext

  @Test
  fun overflowHiddenClipsZeroRadiusFrameLayout() {
    val view = FrameLayout(context)
    val state = ViewState(view)

    state.clipsToBounds = true
    state.cornerRadius = 0.0
    state.afterUpdate()

    assertTrue("overflow hidden should enable outline clipping even at radius 0", view.clipToOutline)
  }

  @Test
  fun overflowVisibleDoesNotClipOutline() {
    val view = FrameLayout(context)
    val state = ViewState(view)

    state.clipsToBounds = false
    state.afterUpdate()

    assertFalse(view.clipToOutline)
  }

  @Test
  fun dropShadowImageKeepsOutlineClippingOff() {
    val view = VisibleImageView(context)
    val state = ViewState(view)

    state.clipsToBounds = true
    view.setDropShadows(arrayOf(DropShadowOptions(0.0, 0.0, 2.0, 0xff0000ff.toDouble())))
    state.afterUpdate()

    assertFalse("drop shadow images should keep outline clipping disabled", view.clipToOutline)
  }
}
