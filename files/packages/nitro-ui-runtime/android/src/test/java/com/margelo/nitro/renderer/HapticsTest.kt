package com.margelo.nitro.renderer

import android.view.HapticFeedbackConstants
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class HapticsTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private var attached = false

  private fun attach() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(FrameLayout(activity))
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
    attached = true
  }

  @After fun detachHost() {
    if (attached) {
      controller.pause(); controller.stop(); controller.destroy()
      AndroidHost.detach(activity, preserve = false)
      RuntimeResources.close()
    }
  }

  private fun last(): Int = shadowOf(activity.window.decorView).lastHapticFeedbackPerformed()

  @Test fun eachCallPlaysTheDocumentedConstantOnApi34() {
    attach()
    val played = mutableListOf<Int>()
    for (style in listOf(HapticImpactStyle.LIGHT, HapticImpactStyle.MEDIUM, HapticImpactStyle.HEAVY, HapticImpactStyle.SOFT, HapticImpactStyle.RIGID)) {
      HybridHaptics.impact(style); played += last()
    }
    for (type in listOf(HapticNotificationType.SUCCESS, HapticNotificationType.WARNING, HapticNotificationType.ERROR)) {
      HybridHaptics.notification(type); played += last()
    }
    HybridHaptics.selection(); played += last()
    println("HAPTICS_PLAYED=$played")
    assertEquals(listOf(6, 1, 0, 6, 1, 16, 0, 17, 26), played)
    assertEquals(
      listOf(
        HapticFeedbackConstants.CONTEXT_CLICK, HapticFeedbackConstants.VIRTUAL_KEY, HapticFeedbackConstants.LONG_PRESS,
        HapticFeedbackConstants.CONTEXT_CLICK, HapticFeedbackConstants.VIRTUAL_KEY,
        HapticFeedbackConstants.CONFIRM, HapticFeedbackConstants.LONG_PRESS, HapticFeedbackConstants.REJECT,
        HapticFeedbackConstants.SEGMENT_TICK,
      ),
      played,
    )
  }

  @Test fun callsBeforeAttachDoNothingAndDoNotThrow() {
    HybridHaptics.impact(HapticImpactStyle.HEAVY)
    HybridHaptics.notification(HapticNotificationType.ERROR)
    HybridHaptics.selection()
    println("HAPTICS_BEFORE_ATTACH_OK")
  }

  @Test fun callsAfterDetachDoNothingAndDoNotThrow() {
    attach()
    HybridHaptics.selection()
    assertEquals(26, last())
    controller.pause(); controller.stop()
    AndroidHost.detach(activity, preserve = true)
    HybridHaptics.impact(HapticImpactStyle.HEAVY)
    HybridHaptics.notification(HapticNotificationType.ERROR)
    println("HAPTICS_AFTER_DETACH=${last()}")
    assertEquals("Expected no feedback after detach", 26, last())
    controller.destroy()
    RuntimeResources.close()
    attached = false
  }
}
