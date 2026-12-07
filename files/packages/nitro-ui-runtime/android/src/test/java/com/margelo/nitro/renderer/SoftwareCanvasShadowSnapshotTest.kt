package com.margelo.nitro.renderer

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.widget.FrameLayout
import android.widget.ImageView
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.navigation.ShadowLayoutNode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], shadows = [ShadowLayoutNode::class])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SoftwareCanvasShadowSnapshotTest {
  @Test
  fun shadowedViewGroupDrawsOverflowingChildIntoSoftwareCanvas() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    val density = context.resources.displayMetrics.density

    val parent = NitroViewGroup(context)
    parent.setBackgroundColor(Color.TRANSPARENT)
    parent.tag = viewState(20.0, 20.0, density, clipsContent = false, alpha = 0.5)
    parent.setBoxShadows(arrayOf(boxShadow(Color.BLACK)), false)

    val child = FrameLayout(context)
    child.setBackgroundColor(Color.RED)
    child.tag = viewState(30.0, 10.0, density, x = -5.0, y = 5.0)
    parent.addView(child)

    parent.measure(exact(20), exact(20))
    parent.layout(0, 0, 20, 20)

    val bitmap = Bitmap.createBitmap(40, 40, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.translate(10f, 10f)

    parent.draw(canvas)

    assertEquals(128, Color.alpha(bitmap.getPixel(7, 20)))
  }

  @Test
  fun shadowedRoundedImageKeepsTransparentCornerOnSoftwareCanvas() {
    val context = ApplicationProvider.getApplicationContext<android.content.Context>()
    val density = context.resources.displayMetrics.density

    val image = VisibleImageView(context)
    image.background = ColorDrawable(Color.RED)
    image.scaleType = ImageView.ScaleType.FIT_XY
    image.tag = viewState(
      20.0,
      20.0,
      density,
      clipsContent = true,
      corners = floatArrayOf(8f, 8f, 8f, 8f),
    )
    image.setDropShadows(arrayOf(dropShadow(Color.BLACK)))

    image.measure(exact(20), exact(20))
    image.layout(0, 0, 20, 20)

    val bitmap = Bitmap.createBitmap(20, 20, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)

    image.draw(canvas)

    assertEquals(0, Color.alpha(bitmap.getPixel(0, 0)))
    assertNotEquals(0, Color.alpha(bitmap.getPixel(10, 10)))
  }

  private fun exact(size: Int) = android.view.View.MeasureSpec.makeMeasureSpec(size, android.view.View.MeasureSpec.EXACTLY)

  private fun viewState(
    width: Double,
    height: Double,
    density: Float,
    x: Double = 0.0,
    y: Double = 0.0,
    clipsContent: Boolean = false,
    alpha: Double = 1.0,
    corners: FloatArray = floatArrayOf(0f, 0f, 0f, 0f),
  ): ViewState =
    ViewState().apply {
      this.density = density
      layoutFrame.set(x, y, width, height)
      this.clipsContent = clipsContent
      this.alpha = alpha
      cornerPixels = corners
      cornerRadii = CornerRadii(corners[0], corners[1], corners[2], corners[3])
      updateClipping()
    }

  private fun boxShadow(color: Int) = BoxShadowOptions(0.0, 0.0, 4.0, 0.0, color, false)

  private fun dropShadow(color: Int) = DropShadowOptions(0.0, 0.0, 4.0, color)
}
