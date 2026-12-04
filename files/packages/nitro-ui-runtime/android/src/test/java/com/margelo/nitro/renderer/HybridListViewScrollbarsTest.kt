package com.margelo.nitro.renderer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class HybridListViewScrollbarsTest {
  @Test
  fun listRecyclerViewUsesScrollViewStyleAndIndicatorPropsStillToggle() {
    val shellClass = Class.forName("com.margelo.nitro.renderer.ListViewShell")
    val stateClass = Class.forName("com.margelo.nitro.renderer.ViewState")
    val hybridListViewClass = Class.forName("com.margelo.nitro.renderer.HybridListView")

    val shell = shellClass.getDeclaredConstructor(android.content.Context::class.java)
      .newInstance(org.robolectric.RuntimeEnvironment.getApplication())
    val state = stateClass.getDeclaredConstructor(Double::class.javaPrimitiveType)
      .newInstance(1.0)

    val ctor = hybridListViewClass.getDeclaredConstructor(shellClass, stateClass)
    ctor.isAccessible = true
    val list = ctor.newInstance(shell, state)

    val recyclerField = hybridListViewClass.getDeclaredField("recyclerView")
    recyclerField.isAccessible = true
    val recyclerView = recyclerField.get(list) as androidx.recyclerview.widget.RecyclerView

    assertEquals(android.R.attr.scrollViewStyle, recyclerView.scrollBarStyle)
    assertTrue(recyclerView.isVerticalScrollBarEnabled)
    assertTrue(recyclerView.isHorizontalScrollBarEnabled)

    val verticalSetter = hybridListViewClass.getMethod("setShowsVerticalScrollIndicator", Boolean::class.javaPrimitiveType)
    val horizontalSetter = hybridListViewClass.getMethod("setShowsHorizontalScrollIndicator", Boolean::class.javaPrimitiveType)
    verticalSetter.invoke(list, false)
    horizontalSetter.invoke(list, false)

    assertFalse(recyclerView.isVerticalScrollBarEnabled)
    assertFalse(recyclerView.isHorizontalScrollBarEnabled)
  }
}
