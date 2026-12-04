package com.margelo.nitroui.example

import android.view.View
import androidx.test.core.app.ApplicationProvider
import com.google.android.material.bottomsheet.BottomSheetBehavior
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.margelo.nitro.navigation.BottomSheetState
import com.margelo.nitro.navigation.HybridNavigationScreen
import com.margelo.nitro.navigation.ModalSheet
import org.junit.Assert.assertEquals
import org.junit.Test
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf

class ModalSheetStateCallbackTest {
  @Test
  fun bottomSheetCallbackEmitsDuplicateRestingState() {
    val activity = Robolectric.buildActivity(MainActivity::class.java).setup().get()
    val screen = HybridNavigationScreen()
    val events = mutableListOf<BottomSheetState>()
    screen.addOnBottomSheetStateChangedListener { state ->
      events += state
    }

    val sheet = ModalSheet().apply {
      this.screen = screen
      onUserDismiss = {}
      show(activity.supportFragmentManager, "sheet")
    }
    shadowOf(activity.mainLooper).idle()

    val dialog = sheet.dialog as BottomSheetDialog
    val behavior = dialog.behavior
    val bottomSheet = dialog.findViewById<View>(com.google.android.material.R.id.design_bottom_sheet)!!

    behavior.state = BottomSheetBehavior.STATE_EXPANDED
    shadowOf(activity.mainLooper).idle()
    behavior.bottomSheetCallback.onStateChanged(bottomSheet, BottomSheetBehavior.STATE_EXPANDED)
    behavior.bottomSheetCallback.onStateChanged(bottomSheet, BottomSheetBehavior.STATE_EXPANDED)

    assertEquals(listOf(BottomSheetState.EXPANDED, BottomSheetState.EXPANDED), events)
  }
}
