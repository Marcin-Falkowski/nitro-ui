package com.margelo.nitro.renderer

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ViewStateClippingTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun overflowHiddenClipsToOutlineAtZeroRadius() {
    val view = FrameLayout(context)
    ViewState(TestHybridView(view)).apply {
      clipsToBounds = true
    }

    assertTrue(view.clipToOutline)
  }

  @Test
  fun overflowVisibleDoesNotClipToOutline() {
    val view = FrameLayout(context)
    ViewState(TestHybridView(view)).apply {
      clipsToBounds = false
    }

    assertFalse(view.clipToOutline)
  }

  @Test
  fun imageWithDropShadowKeepsOutlineClippingOff() {
    val view = VisibleImageView(context)
    val state = ViewState(TestHybridView(view))

    view.setDropShadows(arrayOf(DropShadowOptions(0.0, 0.0, 2.0, 0.0, 0xff0000ff.toDouble())))
    state.clipsToBounds = true

    assertFalse(view.clipToOutline)
  }

  private class TestHybridView(override val view: View) : HybridViewSpec
}
