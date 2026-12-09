package com.margelo.nitro.widgets

import android.appwidget.AppWidgetManager
import android.content.Context
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.invoke
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class HybridAndroidWidgets : HybridAndroidWidgetsSpec() {
  companion object : HybridAndroidWidgetsSpec.Companion {
    private val context: Context
      get() = AndroidHost.context.applicationContext

    override fun setTimelines(kind: String, json: String) {
      NitroWidgetStore.setTimelines(context, kind, json)
      NitroGlanceWidgets.update(context, kind)
    }

    override fun setOnUpdateRequest(listener: Callback<(kind: String) -> Unit>) {
      NitroWidgetStore.onUpdateRequest = listener
    }

    override fun setOnAction(listener: Callback<(json: String) -> Unit>) {
      NitroWidgetStore.onAction = listener
      // Actions taken while the app wasn't running reach it now.
      for (event in NitroWidgetStore.drainActions(context)) listener(event)
    }

    override fun setData(kind: String, json: String) {
      NitroWidgetStore.preferences(context).edit().putString(NitroWidgetStore.dataKey(kind), json).apply()
    }

    override fun getData(kind: String): String? =
      NitroWidgetStore.preferences(context).getString(NitroWidgetStore.dataKey(kind), null)

    override fun removeData(kind: String) {
      NitroWidgetStore.preferences(context).edit().remove(NitroWidgetStore.dataKey(kind)).apply()
    }

    override fun getImagesDirectory(): String = imagesDirectory(context).absolutePath

    override fun preloadImage(key: String, url: String, maxBytes: Double): Promise<Unit> = Promise.parallel {
      val destination = imageFile(context, key)
      val connection = URL(url).openConnection() as HttpURLConnection
      try {
        val status = connection.responseCode
        if (status !in 200..299) throw IOException("Downloading $url failed with status $status.")
        val length = connection.contentLengthLong
        if (length > maxBytes) throw IOException("The image at $url is $length bytes, over the limit of ${maxBytes.toLong()}.")
        destination.parentFile?.mkdirs()
        val temporary = File(destination.parentFile, "${destination.name}.download")
        connection.inputStream.use { input ->
          temporary.outputStream().use { output ->
            val buffer = ByteArray(16 * 1024)
            var total = 0L
            while (true) {
              val read = input.read(buffer)
              if (read < 0) break
              total += read
              if (total > maxBytes) throw IOException("The image at $url is over the limit of ${maxBytes.toLong()} bytes.")
              output.write(buffer, 0, read)
            }
          }
        }
        if (!temporary.renameTo(destination)) throw IOException("Couldn't store the image for $key.")
      } finally {
        connection.disconnect()
      }
    }

    override fun removeImage(key: String) {
      imageFile(context, key).delete()
    }

    override fun getPlacedWidgets(): Array<AndroidPlacedWidget> {
      val manager = AppWidgetManager.getInstance(context)
      return NitroGlanceWidgets.receivers(context).flatMap { (kind, component) ->
        manager.getAppWidgetIds(component).map { id ->
          val options = manager.getAppWidgetOptions(id)
          val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH).toDouble()
          val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT).toDouble()
          AndroidPlacedWidget(kind, width, height)
        }
      }.toTypedArray()
    }

    private fun imagesDirectory(context: Context) = File(context.filesDir, "NitroWidgetImages")

    // Matches encodeURIComponent, which the JavaScript side uses for the same file name.
    private fun imageFile(context: Context, key: String): File {
      val name = URLEncoder.encode(key, "UTF-8").replace("+", "%20").replace("%21", "!").replace("%27", "'")
        .replace("%28", "(").replace("%29", ")").replace("%7E", "~")
      return File(imagesDirectory(context), name)
    }
  }
}
