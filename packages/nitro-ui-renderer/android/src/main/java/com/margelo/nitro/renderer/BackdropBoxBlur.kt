package com.margelo.nitro.renderer

import android.graphics.Bitmap
import androidx.annotation.Keep

@Keep
internal object BackdropBoxBlur {
  /**
   * Blurs the premultiplied [input] into [output] of the same size, with one sigma per row (vertical) or
   * column. Before blurring, the border of the covered area from [left] to [right] and [top] to [bottom] is
   * repeated outward on the sides set in [sides]: 1 left, 2 top, 4 right, 8 bottom.
   */
  @JvmStatic
  external fun filter(input: Bitmap, output: Bitmap, sigmas: FloatArray, vertical: Boolean, left: Int, top: Int, right: Int, bottom: Int, sides: Int)
}
