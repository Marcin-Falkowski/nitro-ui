package android.content

import android.net.Uri

open class Intent(val action: String?, private val data: Uri?) {
  val dataString: String? get() = data?.toString()
  fun addFlags(flags: Int): Intent = this
  companion object {
    const val ACTION_VIEW = "android.intent.action.VIEW"
    const val FLAG_ACTIVITY_NEW_TASK = 0x10000000
  }
}

abstract class Context {
  abstract val applicationContext: Context
  abstract fun startActivity(intent: Intent)
}

class ActivityNotFoundException : RuntimeException()
