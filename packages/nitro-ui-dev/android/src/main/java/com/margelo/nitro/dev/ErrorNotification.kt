package com.margelo.nitro.dev

import android.app.Activity
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.widget.LinearLayout
import android.widget.PopupWindow
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/** The error count at the bottom of the screen. */
internal object ErrorNotification {
  private var popup: PopupWindow? = null
  private var content: LinearLayout? = null
  private var onPress: (() -> Unit)? = null
  private var observedDecor: View? = null
  private var layoutListener: ViewTreeObserver.OnGlobalLayoutListener? = null
  private var lastOffset = -1
  private var pillWidth = 0
  private var pillHeight = 0
  private var marginBottom = 0

  fun show(activity: Activity, errors: Int, warnings: Int, onPress: () -> Unit) {
    this.onPress = onPress
    val style = DevStyle(activity)
    val isNew = popup == null
    val content = content ?: LinearLayout(activity).also { content ->
      content.orientation = LinearLayout.HORIZONTAL
      content.gravity = Gravity.CENTER_VERTICAL
      content.setPadding(style.px(12f), 0, style.px(12f), 0)
      content.setOnClickListener { this.onPress?.invoke() }
      this.content = content
    }
    content.removeAllViews()
    if (errors > 0) content.addView(part(activity, style, errors, "Error", style.pink))
    if (warnings > 0) {
      val part = part(activity, style, warnings, "Warning", style.yellow)
      if (errors > 0) (part.layoutParams as LinearLayout.LayoutParams).marginStart = style.px(12f)
      content.addView(part)
    }
    content.contentDescription =
      "$errors ${if (errors == 1) "error" else "errors"}, $warnings ${if (warnings == 1) "warning" else "warnings"}"
    val height = style.px(36f)
    content.measure(View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED), View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY))
    val decor = activity.window.decorView
    pillWidth = content.measuredWidth
    pillHeight = height
    marginBottom = style.px(12f)
    val offset = bottomOffset(decor, pillWidth, marginBottom)
    lastOffset = offset
    if (isNew) {
      val popup = PopupWindow(content, pillWidth, height)
      // The popup draws its shadow from its own background.
      popup.setBackgroundDrawable(style.rounded(if (style.isDark) style.grouped else style.background, 18f, style.separator))
      popup.elevation = style.dp(2f)
      popup.animationStyle = android.R.style.Animation_Toast
      this.popup = popup
      popup.showAtLocation(decor, Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL, 0, offset)
    } else {
      popup?.update(0, offset, pillWidth, height)
    }
    observeLayout(decor)
  }

  fun hide() {
    removeLayoutObserver()
    popup?.dismiss()
    popup = null
    content = null
    onPress = null
    lastOffset = -1
    pillWidth = 0
    pillHeight = 0
    marginBottom = 0
  }

  private fun observeLayout(decor: View) {
    if (observedDecor === decor && layoutListener != null) return
    removeLayoutObserver()
    val listener = ViewTreeObserver.OnGlobalLayoutListener {
      val currentPopup = popup ?: return@OnGlobalLayoutListener
      if (!currentPopup.isShowing) return@OnGlobalLayoutListener
      val nextOffset = bottomOffset(decor, pillWidth, marginBottom)
      if (nextOffset != lastOffset) {
        lastOffset = nextOffset
        currentPopup.update(0, nextOffset, pillWidth, pillHeight)
      }
    }
    decor.viewTreeObserver.addOnGlobalLayoutListener(listener)
    observedDecor = decor
    layoutListener = listener
  }

  private fun removeLayoutObserver() {
    val listener = layoutListener
    val decor = observedDecor
    if (listener != null && decor != null) {
      val observer = decor.viewTreeObserver
      if (observer.isAlive) observer.removeOnGlobalLayoutListener(listener)
    }
    observedDecor = null
    layoutListener = null
  }

  private fun bottomOffset(decor: View, width: Int, margin: Int): Int {
    val insets = ViewCompat.getRootWindowInsets(decor)?.getInsets(WindowInsetsCompat.Type.systemBars())
    val systemBottom = insets?.bottom ?: 0
    return maxOf(systemBottom, bottomBarInset(decor, width)) + margin
  }

  private fun bottomBarInset(decor: View, pillWidth: Int): Int {
    if (decor.width <= 0 || decor.height <= 0) return 0
    val decorLocation = IntArray(2)
    decor.getLocationInWindow(decorLocation)
    val decorBottom = decorLocation[1] + decor.height
    val decorMidY = decorLocation[1] + decor.height / 2
    val centerX = decorLocation[0] + decor.width / 2
    val halfWidth = maxOf(pillWidth, 1) / 2
    val location = IntArray(2)
    return findBottomBarInset(decor, decorBottom, decorMidY, centerX - halfWidth, centerX + halfWidth, location)
  }

  private fun findBottomBarInset(
    view: View,
    decorBottom: Int,
    decorMidY: Int,
    pillLeft: Int,
    pillRight: Int,
    location: IntArray,
  ): Int {
    if (view.visibility != View.VISIBLE || view.alpha <= 0.01f) return 0
    if (isBottomNavigationBar(view)) {
      if (view.width <= 0 || view.height <= 0) return 0
      view.getLocationInWindow(location)
      val top = location[1]
      val left = location[0]
      val right = left + view.width
      if (top > decorMidY && top < decorBottom && right > pillLeft && left < pillRight) {
        return decorBottom - top
      }
      return 0
    }
    if (view !is ViewGroup) return 0
    var inset = 0
    for (index in 0 until view.childCount) {
      val childInset = findBottomBarInset(view.getChildAt(index), decorBottom, decorMidY, pillLeft, pillRight, location)
      if (childInset > inset) inset = childInset
    }
    return inset
  }

  private fun isBottomNavigationBar(view: View): Boolean {
    var type: Class<*>? = view.javaClass
    while (type != null) {
      val name = type.name
      if (name == "com.google.android.material.navigation.NavigationBarView" ||
        name == "com.google.android.material.bottomnavigation.BottomNavigationView"
      ) {
        return true
      }
      type = type.superclass
    }
    return false
  }

  private fun part(activity: Activity, style: DevStyle, count: Int, name: String, color: Int): View {
    val part = LinearLayout(activity)
    part.orientation = LinearLayout.HORIZONTAL
    part.gravity = Gravity.CENTER_VERTICAL
    val dot = View(activity)
    dot.background = style.rounded(color, 4f)
    part.addView(dot, LinearLayout.LayoutParams(style.px(8f), style.px(8f)))
    val label = TextView(activity)
    label.text = "$count $name${if (count == 1) "" else "s"}"
    style.text(label, 14f, style.label)
    val labelParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
    labelParams.marginStart = style.px(6f)
    part.addView(label, labelParams)
    val params = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT)
    part.layoutParams = params
    return part
  }
}
