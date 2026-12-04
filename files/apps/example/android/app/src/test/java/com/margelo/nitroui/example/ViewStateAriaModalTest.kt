package com.margelo.nitroui.example

import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.renderer.ViewState
import org.junit.Assert.assertEquals
import org.junit.Test

class ViewStateAriaModalTest {
  @Test
  fun firstModalDetach_keepsBackgroundHiddenWhileSecondModalRemains() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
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

    assertEquals(
      View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
      background.importantForAccessibility,
    )

    parent.removeView(firstModal)

    assertEquals(
      "background should stay hidden while another modal sibling is still attached",
      View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
      background.importantForAccessibility,
    )
  }
}
