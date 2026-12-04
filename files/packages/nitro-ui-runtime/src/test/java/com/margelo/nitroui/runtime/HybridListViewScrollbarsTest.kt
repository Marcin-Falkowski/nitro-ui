package com.margelo.nitroui.runtime

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import androidx.recyclerview.widget.RecyclerView
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.robolectric.RobolectricTestRunner
import org.junit.runner.RunWith

@RunWith(RobolectricTestRunner::class)
class HybridListViewScrollbarsTest {
  private val context: Context = ApplicationProvider.getApplicationContext()

  @Test
  fun recyclerViewWithoutScrollViewStyleDoesNotCreateScrollbarDrawable() {
    val recyclerView = RecyclerView(context)
    recyclerView.isVerticalScrollBarEnabled = true
    recyclerView.isHorizontalScrollBarEnabled = true

    assertFalse(recyclerView.isVerticalScrollBarEnabled && recyclerView.verticalScrollbarThumbDrawable != null)
    assertFalse(recyclerView.isHorizontalScrollBarEnabled && recyclerView.horizontalScrollbarThumbDrawable != null)
  }

  @Test
  fun recyclerViewWithScrollViewStyleCreatesScrollbarDrawableAndCanBeDisabled() {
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
