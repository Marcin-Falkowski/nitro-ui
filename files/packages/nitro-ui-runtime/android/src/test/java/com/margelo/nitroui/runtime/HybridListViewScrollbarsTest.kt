package com.margelo.nitroui.runtime

import android.content.Context
import androidx.recyclerview.widget.RecyclerView
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class HybridListViewScrollbarsTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun recyclerViewWithoutScrollViewStyleDoesNotCreateScrollbarThumbs() {
    val recyclerView = RecyclerView(context)
    recyclerView.isVerticalScrollBarEnabled = true
    recyclerView.isHorizontalScrollBarEnabled = true

    assertFalse(recyclerView.isVerticalScrollBarEnabled && recyclerView.verticalScrollbarThumbDrawable != null)
    assertFalse(recyclerView.isHorizontalScrollBarEnabled && recyclerView.horizontalScrollbarThumbDrawable != null)
  }

  @Test
  fun recyclerViewWithScrollViewStyleCreatesScrollbarThumbsAndPropsCanDisableThem() {
    val recyclerView = RecyclerView(context, null, android.R.attr.scrollViewStyle)

    assertTrue(recyclerView.isVerticalScrollBarEnabled)
    assertTrue(recyclerView.isHorizontalScrollBarEnabled)
    assertNotNull(recyclerView.verticalScrollbarThumbDrawable)
    assertNotNull(recyclerView.horizontalScrollbarThumbDrawable)

    recyclerView.isVerticalScrollBarEnabled = false
    recyclerView.isHorizontalScrollBarEnabled = false

    assertFalse(recyclerView.isVerticalScrollBarEnabled)
    assertFalse(recyclerView.isHorizontalScrollBarEnabled)
  }
}
