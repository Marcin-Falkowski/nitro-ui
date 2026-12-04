package com.margelo.nitro.renderer

import android.content.Context
import android.os.Build
import android.widget.FrameLayout
import androidx.test.core.app.ApplicationProvider
import com.margelo.nitro.core.Promise
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [Build.VERSION_CODES.S])
class ViewStateClippingTest {
  private val context: Context
    get() = ApplicationProvider.getApplicationContext()

  @Test
  fun overflowHiddenClipsZeroRadiusFrameLayout() {
    val view = FrameLayout(context)
    val state = ViewState(view)

    state.clipsToBounds = true
    state.cornerRadius = 0.0
    state.afterUpdate()

    assertTrue(view.clipToOutline)
  }

  @Test
  fun overflowVisibleDoesNotClipOutline() {
    val view = FrameLayout(context)
    val state = ViewState(view)

    state.clipsToBounds = false
    state.afterUpdate()

    assertFalse(view.clipToOutline)
  }

  @Test
  fun dropShadowImageKeepsOutlineClippingOff() {
    val view = VisibleImageView(context)
    val state = ViewState(view)
    state.bind(FakeHybridImage())

    state.clipsToBounds = true
    view.setDropShadows(arrayOf(DropShadowOptions(0.0, 0.0, 2.0, 0xff0000ff.toDouble())))
    state.afterUpdate()

    assertFalse(view.clipToOutline)
  }

  private class FakeHybridImage : HybridImageSpec() {
    override val width: Double = 1.0
    override val height: Double = 1.0
    override fun toRawPixelData(allowGpu: Boolean?): RawPixelData = throw UnsupportedOperationException()
    override fun toRawPixelDataAsync(allowGpu: Boolean?): Promise<RawPixelData> = throw UnsupportedOperationException()
    override fun toEncodedImageData(format: ImageFormat, quality: Double?): EncodedImageData = throw UnsupportedOperationException()
    override fun toEncodedImageDataAsync(format: ImageFormat, quality: Double?): Promise<EncodedImageData> = throw UnsupportedOperationException()
    override fun toBase64Async(format: ImageFormat, quality: Double?): Promise<String> = throw UnsupportedOperationException()
    override fun resize(width: Double, height: Double): HybridImageSpec = throw UnsupportedOperationException()
    override fun resizeAsync(width: Double, height: Double): Promise<HybridImageSpec> = throw UnsupportedOperationException()
    override fun rotate(degrees: Double, allowFastFlagRotation: Boolean?): HybridImageSpec = throw UnsupportedOperationException()
    override fun rotateAsync(degrees: Double, allowFastFlagRotation: Boolean?): Promise<HybridImageSpec> = throw UnsupportedOperationException()
    override fun crop(startX: Double, startY: Double, endX: Double, endY: Double): HybridImageSpec = throw UnsupportedOperationException()
    override fun cropAsync(startX: Double, startY: Double, endX: Double, endY: Double): Promise<HybridImageSpec> = throw UnsupportedOperationException()
    override fun mirrorHorizontally(): HybridImageSpec = throw UnsupportedOperationException()
    override fun mirrorHorizontallyAsync(): Promise<HybridImageSpec> = throw UnsupportedOperationException()
    override fun saveToFileAsync(path: String, format: ImageFormat, quality: Double?): Promise<Unit> = throw UnsupportedOperationException()
    override fun saveToTemporaryFileAsync(format: ImageFormat, quality: Double?): Promise<String> = throw UnsupportedOperationException()
    override fun renderInto(image: HybridImageSpec, x: Double, y: Double, width: Double, height: Double): HybridImageSpec = throw UnsupportedOperationException()
    override fun renderIntoAsync(image: HybridImageSpec, x: Double, y: Double, width: Double, height: Double): Promise<HybridImageSpec> = throw UnsupportedOperationException()
  }
}
