package com.margelo.nitro.renderer

import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View
import android.widget.FrameLayout
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.core.RuntimeResources
import com.margelo.nitro.navigation.ShadowLayoutNode
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.LooperMode
import org.robolectric.util.ReflectionHelpers

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@LooperMode(LooperMode.Mode.PAUSED)
class HapticsTest {
  private val controller = Robolectric.buildActivity(FragmentActivity::class.java)
  private val activity = controller.get()
  private val realSdk = Build.VERSION.SDK_INT

  @Before fun attachHost() {
    activity.setTheme(com.google.android.material.R.style.Theme_Material3_DayNight_NoActionBar)
    controller.setup()
    activity.setContentView(FrameLayout(activity))
    AndroidHost.attach(activity) {}
    RuntimeResources.setActive(true)
  }

  @After fun detachHost() {
    ReflectionHelpers.setStaticField(Build.VERSION::class.java, "SDK_INT", realSdk)
    controller.pause()
    controller.stop()
    controller.destroy()
    AndroidHost.detach(activity, preserve = false)
    RuntimeResources.close()
  }

  private val decor: View get() = activity.window.decorView

  private fun last(): Int = shadowOf(decor).lastHapticFeedbackPerformed()

  private fun expect(label: String, expected: Int, call: () -> Unit) {
    // Reset to a sentinel so each call must record its own constant.
    decor.performHapticFeedback(999)
    call()
    val actual = last()
    println("HAPTIC $label sdk=${Build.VERSION.SDK_INT} -> $actual (expected $expected)")
    assertEquals("$label on SDK ${Build.VERSION.SDK_INT}", expected, actual)
  }

  private fun setSdk(sdk: Int) = ReflectionHelpers.setStaticField(Build.VERSION::class.java, "SDK_INT", sdk)

  @Test fun impactStylesMapToTheDocumentedConstants() {
    assertNotNull(AndroidHost.decorView)
    expect("impact light", HapticFeedbackConstants.CONTEXT_CLICK) { HybridHaptics.impact(HapticImpactStyle.LIGHT) }
    expect("impact soft", HapticFeedbackConstants.CONTEXT_CLICK) { HybridHaptics.impact(HapticImpactStyle.SOFT) }
    expect("impact medium", HapticFeedbackConstants.VIRTUAL_KEY) { HybridHaptics.impact(HapticImpactStyle.MEDIUM) }
    expect("impact rigid", HapticFeedbackConstants.VIRTUAL_KEY) { HybridHaptics.impact(HapticImpactStyle.RIGID) }
    expect("impact heavy", HapticFeedbackConstants.LONG_PRESS) { HybridHaptics.impact(HapticImpactStyle.HEAVY) }
  }

  @Test fun notificationsOnApi34UseConfirmAndReject() {
    expect("notification success", HapticFeedbackConstants.CONFIRM) { HybridHaptics.notification(HapticNotificationType.SUCCESS) }
    expect("notification warning", HapticFeedbackConstants.LONG_PRESS) { HybridHaptics.notification(HapticNotificationType.WARNING) }
    expect("notification error", HapticFeedbackConstants.REJECT) { HybridHaptics.notification(HapticNotificationType.ERROR) }
  }

  @Test fun notificationsBeforeApi30FallBack() {
    setSdk(29)
    expect("notification success", HapticFeedbackConstants.CONTEXT_CLICK) { HybridHaptics.notification(HapticNotificationType.SUCCESS) }
    expect("notification warning", HapticFeedbackConstants.LONG_PRESS) { HybridHaptics.notification(HapticNotificationType.WARNING) }
    expect("notification error", HapticFeedbackConstants.LONG_PRESS) { HybridHaptics.notification(HapticNotificationType.ERROR) }
    setSdk(30)
    expect("notification success", HapticFeedbackConstants.CONFIRM) { HybridHaptics.notification(HapticNotificationType.SUCCESS) }
    expect("notification error", HapticFeedbackConstants.REJECT) { HybridHaptics.notification(HapticNotificationType.ERROR) }
  }

  @Test fun selectionUsesSegmentTickFromApi34AndClockTickBefore() {
    expect("selection", HapticFeedbackConstants.SEGMENT_TICK) { HybridHaptics.selection() }
    setSdk(33)
    expect("selection", HapticFeedbackConstants.CLOCK_TICK) { HybridHaptics.selection() }
  }

  @Test fun callsWhileDetachedDoNothing() {
    val oldDecor = decor
    oldDecor.performHapticFeedback(999)
    AndroidHost.detach(activity, preserve = true)
    assertEquals(null, AndroidHost.decorView)
    HybridHaptics.impact(HapticImpactStyle.HEAVY)
    HybridHaptics.notification(HapticNotificationType.ERROR)
    HybridHaptics.selection()
    val after = shadowOf(oldDecor).lastHapticFeedbackPerformed()
    println("HAPTIC detached -> $after (expected 999)")
    assertEquals(999, after)
  }
}
