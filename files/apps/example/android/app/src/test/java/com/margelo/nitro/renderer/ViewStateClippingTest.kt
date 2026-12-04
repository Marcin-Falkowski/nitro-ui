package com.margelo.nitro.renderer

import android.content.Context
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ViewStateClippingTest {
  private val context: Context
    get() = ApplicationProvider.getApplicationContext()

  @Test
  fun overflowHiddenClipsZeroRadiusFrameLayout() {
    val view = FrameLayout(context)
    val state = ViewState(view)

    state.clipsToBounds = true
    state.cornerRadius = 0.0
    state.afterUpdate()

    assertTrue(view.clipToOutline)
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

    assertFalse(view.clipToOutline)
  }
}
