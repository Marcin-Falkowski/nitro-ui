package com.margelo.nitro.links

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.invoke

class HybridLinking : HybridLinkingSpec() {
  companion object : HybridLinkingSpec.Companion {
    private lateinit var context: Context
    private var onURL: Callback<(url: String) -> Unit>? = null
    private var launchURL: String? = null

    /** Receives a deep link from the Activity's Intent, on launch and while running. */
    internal fun receive(intent: Intent, launching: Boolean) {
      if (intent.action != Intent.ACTION_VIEW) return
      val url = intent.dataString ?: return
      if (launching) {
        // A recreated Activity, such as after a rotation, has the same launch Intent.
        if (launchURL == url) return
        launchURL = url
      }
      onURL?.invoke(url)
    }

    override fun setOnURL(onURL: Callback<(url: String) -> Unit>?) {
      this.onURL = onURL
      val url = launchURL
      if (onURL != null && url != null) onURL(url)
    }

    internal fun initialize(context: Context) {
      this.context = context.applicationContext
    }

    override fun openURL(url: String): Promise<Unit> {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url).normalizeScheme())
      // The application context has no task of its own to open the other app in.
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return try {
        context.startActivity(intent)
        Promise.resolved(Unit)
      } catch (error: ActivityNotFoundException) {
        Promise.rejected(IllegalArgumentException("No app could open $url.", error))
      }
    }
  }
}
