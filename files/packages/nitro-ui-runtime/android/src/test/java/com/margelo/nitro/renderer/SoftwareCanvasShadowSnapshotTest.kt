package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Build
import android.view.View
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class SoftwareCanvasShadowSnapshotTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test fun nitroViewGroupSoftwareCanvasSnapshot() {
    assumeTrue(Build.VERSION.SDK_INT >= 31)
    val view = NitroViewGroup(context)
    val child = View(context)
    child.background = ColorDrawable(Color.RED)
    view.addView(child)

    val state = basicState()
    state.layoutFrame.width = 20.0
    state.layoutFrame.height = 20.0
    view.tag = state

    val childState = basicState()
    childState.layoutFrame.width = 20.0
    childState.layoutFrame.height = 20.0
    child.tag = childState

    measureAndLayout(view)
    child.layout(0, 0, 20, 20)

    view.setBoxShadows(arrayOf(BoxShadowOptions().apply {
      color = 0xFF000000.toInt()
      blurRadius = 8.0
      offsetY = 4.0
    }))

    drawSoftware(view)
  }

  @Test fun visibleImageViewSoftwareCanvasSnapshot() {
    assumeTrue(Build.VERSION.SDK_INT >= 31)
    val view = VisibleImageView(context)
    view.background = ColorDrawable(Color.BLUE)

    val state = basicState()
    state.layoutFrame.width = 20.0
    state.layoutFrame.height = 20.0
    view.tag = state

    measureAndLayout(view)

    view.setDropShadows(arrayOf(DropShadowOptions().apply {
      color = 0xFF000000.toInt()
      standardDeviation = 4.0
      offsetY = 4.0
    }))

    drawSoftware(view)
  }

  private fun basicState(): ViewState {
    val state = ViewState()
    state.density = context.resources.displayMetrics.density
    state.borderColor = intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT)
    state.borderPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.cornerPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.overflowInset = 0f
    return state
  }

  private fun measureAndLayout(view: View) {
    val width = View.MeasureSpec.makeMeasureSpec(20, View.MeasureSpec.EXACTLY)
    val height = View.MeasureSpec.makeMeasureSpec(20, View.MeasureSpec.EXACTLY)
    view.measure(width, height)
    view.layout(0, 0, 20, 20)
  }

  private fun drawSoftware(view: View) {
    val bitmap = Bitmap.createBitmap(32, 32, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    assertFalse(canvas.isHardwareAccelerated)
    view.draw(canvas)
  }
}
