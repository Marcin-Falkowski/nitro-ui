package com.margelo.nitro.renderer

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.view.View
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.core.BuildConfig
import java.lang.reflect.Field
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class SoftwareCanvasShadowSnapshotTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test fun nitroViewGroupSoftwareCanvasDoesNotThrow() {
    val view = NitroViewGroup(context)
    configureContainer(view)
    attachShadowRenderer(view)
    drawSoftware(view)
  }

  @Test fun visibleImageViewSoftwareCanvasDoesNotThrow() {
    val view = VisibleImageView(context)
    configureLeaf(view)
    attachShadowRenderer(view)
    drawSoftware(view)
  }

  private fun configureContainer(view: NitroViewGroup) {
    val child = View(context)
    child.setBackgroundColor(Color.RED)
    view.addView(child, FrameLayout.LayoutParams(20, 20))
    measureAndLayout(view)
    measureAndLayout(child)
    child.layout(0, 0, 20, 20)
    child.invalidate()
    val state = ViewState()
    state.density = context.resources.displayMetrics.density
    state.borderColor = intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT)
    state.borderPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.cornerPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.overflowInset = 0f
    state.shadowColor = Color.BLACK
    state.shadowOpacity = 1f
    state.shadowRadius = 8f
    state.shadowX = 0f
    state.shadowY = 4f
    view.tag = state
  }

  private fun configureLeaf(view: VisibleImageView) {
    view.setBackgroundColor(Color.BLUE)
    measureAndLayout(view)
    val state = ViewState()
    state.density = context.resources.displayMetrics.density
    state.borderColor = intArrayOf(Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT, Color.TRANSPARENT)
    state.borderPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.cornerPixels = floatArrayOf(0f, 0f, 0f, 0f)
    state.overflowInset = 0f
    state.shadowColor = Color.BLACK
    state.shadowOpacity = 1f
    state.shadowRadius = 8f
    state.shadowX = 0f
    state.shadowY = 4f
    view.tag = state
  }

  private fun measureAndLayout(view: View) {
    val width = View.MeasureSpec.makeMeasureSpec(20, View.MeasureSpec.EXACTLY)
    val height = View.MeasureSpec.makeMeasureSpec(20, View.MeasureSpec.EXACTLY)
    view.measure(width, height)
    view.layout(0, 0, 20, 20)
  }

  private fun attachShadowRenderer(view: View) {
    val state = view.tag as ViewState
    assertNotEquals(0, state.shadowColor)
    assertNotNull(createShadowRenderer(view, state))
  }

  private fun createShadowRenderer(view: View, state: ViewState): Any {
    val clazz = Class.forName("com.margelo.nitro.renderer.ShadowRenderer")
    val ctor = clazz.declaredConstructors.single()
    ctor.isAccessible = true
    val renderer = ctor.newInstance(state)
    val field: Field = view.javaClass.getDeclaredField("shadows")
    field.isAccessible = true
    field.set(view, renderer)
    return renderer
  }

  private fun drawSoftware(view: View) {
    val bitmap = Bitmap.createBitmap(32, 32, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    assertEquals(false, canvas.isHardwareAccelerated)
    view.draw(canvas)
  }
}
