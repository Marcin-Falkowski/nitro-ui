package com.margelo.nitro.navigation

import android.animation.Animator
import android.animation.AnimatorSet
import android.view.View
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import androidx.transition.ChangeBounds
import androidx.transition.TransitionValues
import com.margelo.nitro.renderer.NitroViewGroup
import org.junit.Assert.assertEquals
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

  private fun animatorChildCount(animator: Animator?): Int = when (animator) {
    null -> 0
    is AnimatorSet -> animator.childAnimations.size
    else -> 1
  }

  private fun transitionValues(view: View, isStart: Boolean, transition: ChangeBounds): TransitionValues {
    val values = TransitionValues(view)
    if (isStart) transition.captureStartValues(values) else transition.captureEndValues(values)
    return values
  }

  @Test fun addsExtraAnimatorForVisibleNitroChild() {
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

    val shared = SharedElementChangeBounds()
    val sharedAnimator = shared.createAnimator(
      sceneRoot,
      transitionValues(startParent, true, shared),
      transitionValues(endParent, false, shared),
    )
    assertNotNull(sharedAnimator)
    assertTrue(animatorChildCount(sharedAnimator) >= 2)

    val baseline = ChangeBounds()
    val baselineAnimator = baseline.createAnimator(
      sceneRoot,
      transitionValues(startParent, true, baseline),
      transitionValues(endParent, false, baseline),
    )
    assertNotNull(baselineAnimator)
    assertEquals(1, animatorChildCount(baselineAnimator))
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
    val animator = transition.createAnimator(
      sceneRoot,
      transitionValues(startParent, true, transition),
      transitionValues(endParent, false, transition),
    )

    assertNotNull(animator)
    assertEquals(1, animatorChildCount(animator))
  }

  @Test fun returnsNullWhenBoundsDoNotChange() {
    val sceneRoot = FrameLayout(activity)
    layout(sceneRoot, 0, 0, 400, 400)

    val start = View(activity)
    val end = View(activity)
    layout(start, 0, 0, 100, 100)
    layout(end, 0, 0, 100, 100)

    val transition = SharedElementChangeBounds()
    val animator = transition.createAnimator(
      sceneRoot,
      transitionValues(start, true, transition),
      transitionValues(end, false, transition),
    )

    assertNull(animator)
  }
}
