package com.margelo.nitro.dev

import android.graphics.drawable.ColorDrawable
import android.view.View
import androidx.appcompat.view.ContextThemeWrapper
import androidx.test.core.app.ApplicationProvider
import com.google.android.material.bottomsheet.BottomSheetDialog
import com.google.android.material.shape.MaterialShapeDrawable
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.junit.runner.RunWith

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class DevSheetAppCompatThemeTest {
  @Test
  fun appCompatThemeWithoutBottomSheetThemeGetsColorDrawableInPlainBottomSheetDialog() {
    val activity = Robolectric.buildActivity(TestActivity::class.java).setup().get()
    activity.setTheme(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)

    val themedContext = ContextThemeWrapper(activity, androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)
    val dialog = BottomSheetDialog(themedContext)
    dialog.setContentView(View(activity))
    dialog.show()

    val sheet = dialog.findViewById<View>(com.google.android.material.R.id.design_bottom_sheet)!!
    assertTrue(sheet.background is ColorDrawable)
    assertFalse(sheet.background is MaterialShapeDrawable)
  }

  @Test
  fun devSheetDoesNotCrashUnderAppCompatActivityTheme() {
    val activity = Robolectric.buildActivity(TestActivity::class.java).setup().get()
    activity.setTheme(androidx.appcompat.R.style.Theme_AppCompat_DayNight_NoActionBar)

    DevSheet(activity, DevStyle(activity), View(activity)) {}
  }
}
