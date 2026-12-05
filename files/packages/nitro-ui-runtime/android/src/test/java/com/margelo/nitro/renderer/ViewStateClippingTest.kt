package com.margelo.nitro.renderer

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class ViewStateClippingTest {
  private fun context(): Context = ApplicationProvider.getApplicationContext()

  @Test
  fun visibleImageViewClipsToOutlineWhenOverflowHiddenWithoutCornerRadius() {
    val view = VisibleImageView(context())
    val state = ViewState(view)

    state.clipsToBounds = true

    assertTrue(view.clipToOutline)
  }

  @Test
  fun visibleImageViewDoesNotClipToOutlineWhenOverflowVisible() {
    val view = VisibleImageView(context())
    val state = ViewState(view)

    state.clipsToBounds = false

    assertFalse(view.clipToOutline)
  }

  @Test
  fun visibleImageViewKeepsOutlineClippingOffWhenDropShadowPaintsOutside() {
    val view = VisibleImageView(context())
    val state = ViewState(view)

    view.setDropShadows(arrayOf(DropShadowOptions(0.0, 0.0, 0.0, 0.0, 0.0, 0)))
    state.clipsToBounds = true

    assertFalse(view.clipToOutline)
  }
}
