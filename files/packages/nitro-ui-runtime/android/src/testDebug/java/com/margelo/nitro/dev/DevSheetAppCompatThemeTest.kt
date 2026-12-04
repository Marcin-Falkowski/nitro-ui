package com.margelo.nitro.dev

import android.app.Activity
import android.os.Bundle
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
  class TestActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
      setTheme(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)
      super.onCreate(savedInstanceState)
    }
  }

  @Test
  fun plainBottomSheetDialogUnderAppCompatThemeUsesNonMaterialBackground() {
    val activity = Robolectric.buildActivity(TestActivity::class.java).setup().get()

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

    DevSheet(activity, DevStyle(activity), View(activity)) {}

    assertTrue(true)
  }
}
