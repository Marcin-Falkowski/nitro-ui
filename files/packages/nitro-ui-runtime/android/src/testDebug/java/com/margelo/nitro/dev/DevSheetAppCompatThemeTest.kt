package com.margelo.nitro.dev

import android.view.View
import androidx.appcompat.view.ContextThemeWrapper
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.shape.MaterialShapeDrawable
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class DevSheetAppCompatThemeTest {
  @Test
  fun plainBottomSheetDialogUnderAppCompatThemeUsesNonMaterialBackground() {
    val activity = Robolectric.buildActivity(TestActivity::class.java).setup().get()
    activity.setTheme(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)

    val dialog = BottomSheetDialog(
      ContextThemeWrapper(activity, androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)
    )
    dialog.setContentView(View(activity))
    dialog.show()

    val sheet = dialog.findViewById<View>(com.google.android.material.R.id.design_bottom_sheet)!!
    assertFalse(sheet.background is MaterialShapeDrawable)
  }

  @Test
  fun devSheetConstructsUnderAppCompatTheme() {
    val activity = Robolectric.buildActivity(TestActivity::class.java).setup().get()
    activity.setTheme(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)

    DevSheet(activity, DevStyle(activity), View(activity)) {}

    assertTrue(true)
  }
}
