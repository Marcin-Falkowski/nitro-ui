package com.margelo.nitro.renderer

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test

class ViewStateAriaModalTest {
  private val context: Context
    get() = ApplicationProvider.getApplicationContext()

  @Test
  fun firstModalDetach_keepsBackgroundHiddenWhileSecondModalRemains() {
    val parent = FrameLayout(context)
    val background = View(context)
    val firstModal = View(context)
    val secondModal = View(context)
    parent.addView(background)
    parent.addView(firstModal)
    parent.addView(secondModal)

    val firstState = ViewState(firstModal)
    val secondState = ViewState(secondModal)

    firstState.ariaModal = true
    secondState.ariaModal = true

    assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, background.importantForAccessibility)
    assertEquals(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS, firstModal.importantForAccessibility)

    parent.removeView(firstModal)

    assertEquals(
      "background should stay hidden while another modal sibling is still attached",
      View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
      background.importantForAccessibility,
    )
  }
}
