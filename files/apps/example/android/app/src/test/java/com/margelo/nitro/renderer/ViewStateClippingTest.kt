package com.margelo.nitro.renderer

import android.os.Build
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [Build.VERSION_CODES.S])
class ViewStateClippingTest {
  private fun stateFor(view: View): ViewState = ViewState(view)

  @Test
  fun overflowHiddenClipsZeroRadiusFrameLayout() {
    val view = FrameLayout(ApplicationProvider.getApplicationContext())
    val state = stateFor(view)
    state.clipsToBounds = true
    state.cornerRadius = 0.0

    state.afterUpdate()

    assertTrue(view.clipToOutline)
    assertTrue(view.clipChildren)
  }

  @Test
  fun overflowVisibleDoesNotClipOutline() {
    val view = FrameLayout(ApplicationProvider.getApplicationContext())
    val state = stateFor(view)
    state.clipsToBounds = false
    state.cornerRadius = 12.0

    state.afterUpdate()

    assertFalse(view.clipToOutline)
    assertFalse(view.clipChildren)
  }
}
