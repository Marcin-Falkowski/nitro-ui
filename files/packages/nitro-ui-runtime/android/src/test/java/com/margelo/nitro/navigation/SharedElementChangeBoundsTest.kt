package com.margelo.nitro.navigation

import android.animation.AnimatorSet
import android.view.View
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import androidx.transition.TransitionValues
import com.margelo.nitro.renderer.NitroViewGroup
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class SharedElementChangeBoundsTest {
  private val activity = Robolectric.buildActivity(FragmentActivity::class.java).setup().get()

  private fun layout(view: View, left: Int, top: Int, right: Int, bottom: Int) {
    view.measure(
      View.MeasureSpec.makeMeasureSpec(right - left, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec(bottom - top, View.MeasureSpec.EXACTLY),
    )
    view.layout(left, top, right, bottom)
  }

  @Test fun animatesParentAndVisibleChildBounds() {
    val sceneRoot = FrameLayout(activity)
    layout(sceneRoot, 0, 0, 400, 400)

    val startParent = NitroViewGroup(activity)
    val startChild = View(activity)
    startParent.addView(startChild)
    layout(startParent, 0, 0, 100, 100)
    layout(startChild, 20, 40, 80, 60)

    val endParent = NitroViewGroup(activity)
    val endChild = View(activity)
    endParent.addView(endChild)
    layout(endParent, 0, 0, 200, 200)
    layout(endChild, 50, 90, 150, 110)

    val transition = SharedElementChangeBounds()
    val startValues = TransitionValues(startParent)
    val endValues = TransitionValues(endParent)
    transition.captureStartValues(startValues)
    transition.captureEndValues(endValues)

    val animator = transition.createAnimator(sceneRoot, startValues, endValues)
    assertNotNull("Expected an animator for the shared element bounds change", animator)
    assertTrue(
      "Expected parent and child bounds animators to be grouped together",
      animator is AnimatorSet && animator.childAnimations.size >= 2,
    )
  }

  @Test fun ignoresInvisibleChildren() {
    val sceneRoot = FrameLayout(activity)
    layout(sceneRoot, 0, 0, 400, 400)

    val startParent = NitroViewGroup(activity)
    val startChild = View(activity)
    startChild.visibility = View.INVISIBLE
    startParent.addView(startChild)
    layout(startParent, 0, 0, 100, 100)
    layout(startChild, 20, 40, 80, 60)

    val endParent = NitroViewGroup(activity)
    val endChild = View(activity)
    endChild.visibility = View.INVISIBLE
    endParent.addView(endChild)
    layout(endParent, 0, 0, 200, 200)
    layout(endChild, 50, 90, 150, 110)

    val transition = SharedElementChangeBounds()
    val startValues = TransitionValues(startParent)
    val endValues = TransitionValues(endParent)
    transition.captureStartValues(startValues)
    transition.captureEndValues(endValues)

    val animator = transition.createAnimator(sceneRoot, startValues, endValues)
    assertNotNull(animator)
    assertTrue(
      "Only the parent should animate when children are invisible",
      animator !is AnimatorSet || animator.childAnimations.size == 1,
    )
  }

  @Test fun returnsNullWhenOnlyChildrenMoveOutsideNitroParent() {
    val sceneRoot = FrameLayout(activity)
    layout(sceneRoot, 0, 0, 400, 400)

    val start = View(activity)
    val end = View(activity)
    layout(start, 0, 0, 100, 100)
    layout(end, 0, 0, 100, 100)

    val transition = SharedElementChangeBounds()
    val startValues = TransitionValues(start)
    val endValues = TransitionValues(end)
    transition.captureStartValues(startValues)
    transition.captureEndValues(endValues)

    val animator = transition.createAnimator(sceneRoot, startValues, endValues)
    assertNull("No animator expected when bounds do not change", animator)
  }
}
