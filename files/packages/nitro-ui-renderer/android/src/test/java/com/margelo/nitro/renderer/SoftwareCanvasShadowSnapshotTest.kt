package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.view.View
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [Build.VERSION_CODES.S], qualifiers = "w360dp-h640dp-xhdpi")
class SoftwareCanvasShadowSnapshotTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun shadowedGroupDrawsIntoSoftwareCanvasWithoutCroppingOverflowChild() {
    val parent = NitroViewGroup(context)
    val parentState = ViewState(parent)
    parentState.bind(TestHybridViewSpec(parent))
    parentState.setFrame(Frame(0.0, 0.0, 40.0, 40.0))
    parentState.opacity = 0.5
    parent.setBoxShadows(
      arrayOf(
        BoxShadowOptions(
          color = 0xFF000000.toDouble(),
          offsetX = 0.0,
          offsetY = 4.0,
          blurRadius = 8.0,
          spreadDistance = 0.0,
          inset = false,
        )
      ),
      useRenderEffectForOutsets = false,
    )

    val child = View(context)
    child.setBackgroundColor(Color.RED)
    val childState = ViewState(child)
    childState.bind(TestHybridViewSpec(child))
    childState.setFrame(Frame(30.0, 0.0, 20.0, 20.0))
    parent.addView(child)

    val spec = View.MeasureSpec.makeMeasureSpec(40, View.MeasureSpec.EXACTLY)
    parent.measure(spec, spec)
    parent.layout(0, 0, 40, 40)

    val bitmap = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    parent.draw(canvas)

    assertFalse("software snapshot should not be hardware accelerated", canvas.isHardwareAccelerated)
    assertTrue(
      "overflow-visible child pixels should remain visible beyond the parent frame",
      Color.red(bitmap.getPixel(45, 10)) > 0,
    )
    assertEquals("outside child content should stay transparent", 0, bitmap.getPixel(55, 10))
  }

  @Test
  fun shadowedRoundedImageDrawsIntoSoftwareCanvasWithTransparentCorners() {
    val view = VisibleImageView(context)
    val state = ViewState(view)
    state.bind(TestHybridViewSpec(view))
    state.setFrame(Frame(0.0, 0.0, 40.0, 40.0))
    state.setCornerRadius(12.0)
    view.setImageDrawable(ColorDrawable(Color.BLUE))
    view.scaleType = android.widget.ImageView.ScaleType.FIT_XY
    view.setDropShadows(
      arrayOf(
        DropShadowOptions(
          color = 0xFF000000.toDouble(),
          offsetX = 0.0,
          offsetY = 2.0,
          blurRadius = 6.0,
        )
      )
    )

    val spec = View.MeasureSpec.makeMeasureSpec(40, View.MeasureSpec.EXACTLY)
    view.measure(spec, spec)
    view.layout(0, 0, 40, 40)

    val bitmap = Bitmap.createBitmap(40, 40, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    view.draw(canvas)

    assertEquals("rounded corner should be clipped transparent on software canvas", 0, bitmap.getPixel(0, 0))
    assertTrue("image interior should still draw", Color.blue(bitmap.getPixel(20, 20)) > 0)
  }
}

private class TestHybridViewSpec(override val view: View) : HybridViewSpec {
  override fun mountChild(child: HybridViewSpec, index: Int) {}
  override fun unmountChild(child: HybridViewSpec) {}
}
