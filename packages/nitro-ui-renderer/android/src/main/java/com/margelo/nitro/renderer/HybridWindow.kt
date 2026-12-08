package com.margelo.nitro.renderer

import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import androidx.core.view.ViewCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver

class HybridWindow
private constructor(
  private val scene: HybridWindowScene,
  private val controller: HybridViewController,
) : HybridWindowSpec() {
  private var isSplashScreenHeld = false
  private var splashScreenHiddenAt = 0L
  private var splashScreenReleased = false
  private val releaseSplashScreen = Runnable { controller.rootState.view.invalidate() }
  private val showOnStart = LifecycleEventObserver { _, event ->
    if (event == Lifecycle.Event.ON_START) makeKeyAndVisible()
  }

  override val screen: HybridScreenSpec = HybridScreen()

  override fun showSplashScreen(resourceName: String) {
    // Android's launch theme supplies the artwork; the storyboard name is iOS-only.
    isSplashScreenHeld = true
  }

  override fun hideSplashScreen() {
    isSplashScreenHeld = false
    startSplashScreenWait()
  }

  private fun startSplashScreenWait() {
    if (splashScreenHiddenAt != 0L) return
    splashScreenHiddenAt = SystemClock.uptimeMillis()
    // A vetoed draw is not retried by itself, so schedule one for when the wait ends.
    controller.rootState.view.postDelayed(releaseSplashScreen, SPLASH_LAYOUT_WAIT_MS)
  }

  fun shouldKeepSplashScreen(): Boolean {
    if (isSplashScreenHeld) return true
    if (splashScreenReleased) return false
    startSplashScreenWait()
    val view = controller.rootState.view
    // A descendant that keeps requesting layout must not hold the starting window forever.
    val timedOut = SystemClock.uptimeMillis() - splashScreenHiddenAt >= SPLASH_LAYOUT_WAIT_MS
    if (timedOut == false && (view.isAttachedToWindow == false || view.isLaidOut == false || hasPendingLayout(view))) return true
    splashScreenReleased = true
    view.removeCallbacks(releaseSplashScreen)
    return false
  }

  private fun hasPendingLayout(view: View): Boolean {
    if (view.visibility == View.GONE) return false
    if (view.isLayoutRequested) return true
    if (view is NitroViewGroup && view.hasPendingLayout) return true
    if (view is ViewGroup) {
      for (index in 0 until view.childCount) {
        val child = view.getChildAt(index)
        if (hasPendingLayout(child)) return true
      }
    }
    return false
  }

  override fun makeKeyAndVisible() {
    if (controller.fragment.isAdded) return
    val activity = AndroidHost.activity
    // Fragments can't change once the Activity has saved its state, so this waits for its next start.
    if (activity.supportFragmentManager.isStateSaved) {
      activity.lifecycle.addObserver(showOnStart)
      return
    }
    activity.lifecycle.removeObserver(showOnStart)
    val root = AndroidHost.rootContainer
    val transaction = activity.supportFragmentManager.beginTransaction()
    transaction.replace(root.id, controller.fragment)
    transaction.commitNow()
    controller.restorePresentations()
    applyWindowInsets(root)
    keepFrameUntilSettled(root)
  }

  private fun applyWindowInsets(container: ViewGroup) {
    val insets = ViewCompat.getRootWindowInsets(container)
    if (insets == null) container.requestApplyInsets() else ViewCompat.dispatchApplyWindowInsets(container, insets)
  }

  private fun keepFrameUntilSettled(container: ViewGroup) {
    val observer = container.viewTreeObserver
    val keep = ViewTreeObserver.OnPreDrawListener { false }
    observer.addOnPreDrawListener(keep)
    container.post {
      val current = if (observer.isAlive) observer else container.viewTreeObserver
      current.removeOnPreDrawListener(keep)
    }
  }

  companion object : HybridWindowSpec.Companion {
    private const val SPLASH_LAYOUT_WAIT_MS = 500L

    override fun constructor(
      scene: HybridWindowSceneSpec,
      rootViewController: HybridViewControllerSpec,
    ): HybridWindow {
      require(scene is HybridWindowScene && rootViewController is HybridViewController) {
        "Expected Android window scene and controller."
      }
      val empty = scene.registeredWindows.isEmpty()
      require(empty) { "Android supports one window per Activity." }
      val window = HybridWindow(scene, rootViewController)
      scene.registeredWindows.add(window)
      return window
    }
  }
}
