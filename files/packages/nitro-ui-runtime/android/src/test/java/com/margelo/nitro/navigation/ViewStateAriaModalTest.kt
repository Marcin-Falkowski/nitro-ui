package com.margelo.nitro.navigation

import android.view.View
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.LayoutNode
import com.margelo.nitro.renderer.ViewState
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.Implements

@Implements(LayoutNode::class, isInAndroidSdk = false, callThroughByDefault = false)
class ShadowLayoutNodeForAriaModal

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNodeForAriaModal::class])
class ViewStateAriaModalTest {
  @Test
  fun removingFirstModal_keepsBackgroundHiddenWhileSecondModalRemains() {
    val activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    val parent = FrameLayout(activity)
    activity.setContentView(parent)

    val background = View(activity)
    val firstModal = View(activity)
    val secondModal = View(activity)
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

  @Test
  fun clearingFirstModal_keepsBackgroundHiddenWhileSecondModalRemains() {
    val activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()
    val parent = FrameLayout(activity)
    activity.setContentView(parent)

    val background = View(activity)
    val firstModal = View(activity)
    val secondModal = View(activity)
    parent.addView(background)
    parent.addView(firstModal)
    parent.addView(secondModal)

    val firstState = ViewState(firstModal)
    val secondState = ViewState(secondModal)

    firstState.ariaModal = true
    secondState.ariaModal = true
    firstState.ariaModal = false

    assertEquals(
      "background should stay hidden while another modal sibling is still attached",
      View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS,
      background.importantForAccessibility,
    )
  }
}
