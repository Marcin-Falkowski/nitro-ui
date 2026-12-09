package com.margelo.nitro.links

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise

// Test double for the nitrogen-generated spec: same Companion interface, no JNI.
abstract class HybridLinkingSpec {
  interface Companion {
    fun openURL(url: String): Promise<Unit>
    fun setOnURL(onURL: Callback<(url: String) -> Unit>?): Unit
  }
}
