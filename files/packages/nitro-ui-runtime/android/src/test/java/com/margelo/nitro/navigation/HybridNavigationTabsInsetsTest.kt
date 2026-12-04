package com.margelo.nitro.navigation

import android.view.View
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.material.bottomnavigation.BottomNavigationView
import java.lang.reflect.Method
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class HybridNavigationTabsInsetsTest {
  private fun makeBarMethod(): Method {
    val method = HybridNavigationTabs.Companion::class.java.getDeclaredMethod("makeBar", android.content.Context::class.java)
    method.isAccessible = true
    return method
  }

  private fun makeBar(): BottomNavigationView {
    val context = org.robolectric.RuntimeEnvironment.getApplication()
    @Suppress("UNCHECKED_CAST")
    return makeBarMethod().invoke(HybridNavigationTabs, context) as BottomNavigationView
  }

  @Test fun barPadsForSystemBarsButNotIme() {
    val bar = makeBar()
    val initialLeft = bar.paddingLeft
    val initialTop = bar.paddingTop
    val initialRight = bar.paddingRight
    val initialBottom = bar.paddingBottom

    val insets = WindowInsetsCompat.Builder()
      .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.of(7, 0, 11, 13))
      .setInsets(WindowInsetsCompat.Type.displayCutout(), Insets.of(0, 0, 0, 0))
      .setInsets(WindowInsetsCompat.Type.ime(), Insets.of(0, 0, 0, 400))
      .build()

    ViewCompat.dispatchApplyWindowInsets(bar, insets)

    assertEquals(initialLeft + 7, bar.paddingLeft)
    assertEquals(initialTop, bar.paddingTop)
    assertEquals(initialRight + 11, bar.paddingRight)
    assertEquals(initialBottom + 13, bar.paddingBottom)
  }

  @Test fun repeatedInsetsReplacePriorSystemBarPaddingInsteadOfAccumulating() {
    val bar = makeBar()
    val initialLeft = bar.paddingLeft
    val initialRight = bar.paddingRight
    val initialBottom = bar.paddingBottom

    ViewCompat.dispatchApplyWindowInsets(
      bar,
      WindowInsetsCompat.Builder()
        .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.of(1, 0, 2, 3))
        .build(),
    )
    ViewCompat.dispatchApplyWindowInsets(
      bar,
      WindowInsetsCompat.Builder()
        .setInsets(WindowInsetsCompat.Type.systemBars(), Insets.of(4, 0, 5, 6))
        .setInsets(WindowInsetsCompat.Type.ime(), Insets.of(0, 0, 0, 300))
        .build(),
    )

    assertEquals(initialLeft + 4, bar.paddingLeft)
    assertEquals(initialRight + 5, bar.paddingRight)
    assertEquals(initialBottom + 6, bar.paddingBottom)
  }
}
