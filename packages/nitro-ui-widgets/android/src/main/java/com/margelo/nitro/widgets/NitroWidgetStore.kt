package com.margelo.nitro.widgets

import android.content.Context
import android.content.SharedPreferences
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.invoke
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.update
import org.json.JSONArray
import org.json.JSONObject

/**
 * Keeps what Android widgets need while the app isn't running: the timelines the app's runtime
 * rendered, data the app stored for them, and actions that wait for the app.
 */
internal object NitroWidgetStore {
  private const val PREFERENCES = "nitro-ui.widgets"
  private const val ACTIONS = "nitro-ui.widgets.actions"
  private const val MAX_QUEUED_ACTIONS = 50

  @Volatile var onUpdateRequest: Callback<(kind: String) -> Unit>? = null
  @Volatile var onAction: Callback<(json: String) -> Unit>? = null

  private val lock = Any()
  private val timelines = HashMap<String, NitroTimelines>()

  /** Changes whenever a timeline is stored, so running Glance sessions read it again. */
  val revision = MutableStateFlow(0L)

  fun preferences(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)

  fun dataKey(kind: String) = "data.$kind"

  private fun timelineKey(kind: String) = "timeline.$kind"

  fun setTimelines(context: Context, kind: String, json: String) {
    val parsed = NitroTimelines.parse(json)
    synchronized(lock) { timelines[kind] = parsed }
    preferences(context).edit().putString(timelineKey(kind), json).apply()
    revision.update { it + 1 }
  }

  fun timelines(context: Context, kind: String): NitroTimelines? {
    synchronized(lock) { timelines[kind]?.let { return it } }
    val json = preferences(context).getString(timelineKey(kind), null) ?: return null
    val parsed = runCatching { NitroTimelines.parse(json) }.getOrNull() ?: return null
    synchronized(lock) { timelines[kind] = parsed }
    return parsed
  }

  /** Asks the app's runtime for a new timeline, when it is running. Otherwise the stored one shows. */
  fun requestUpdate(kind: String) {
    onUpdateRequest?.invoke(kind)
  }

  /** Hands an action to the app, or keeps it until the app listens. */
  fun recordAction(context: Context, kind: String, action: String, value: Boolean?) {
    val event = JSONObject().put("kind", kind).put("action", action).put("value", value ?: JSONObject.NULL).toString()
    val listener = onAction
    if (listener != null) {
      listener(event)
      return
    }
    synchronized(lock) {
      val preferences = preferences(context)
      val queue = JSONArray(preferences.getString(ACTIONS, "[]"))
      queue.put(event)
      while (queue.length() > MAX_QUEUED_ACTIONS) queue.remove(0)
      preferences.edit().putString(ACTIONS, queue.toString()).apply()
    }
  }

  fun drainActions(context: Context): List<String> {
    synchronized(lock) {
      val preferences = preferences(context)
      val queue = JSONArray(preferences.getString(ACTIONS, "[]"))
      preferences.edit().remove(ACTIONS).apply()
      return List(queue.length()) { queue.getString(it) }
    }
  }
}

/** A kind's timelines, one per family, as the app's runtime rendered them. */
internal class NitroTimelines(val background: String?, val families: List<NitroFamilyTimeline>) {
  /** The family laid out for the size closest to the widget's, preferring ones that fit. */
  fun family(width: Float, height: Float): NitroFamilyTimeline? {
    val fitting = families.filter { it.width <= width + 1 && it.height <= height + 1 }
    val candidates = fitting.ifEmpty { families }
    return candidates.minByOrNull { Math.abs(it.width * it.height - width * height) }
  }

  companion object {
    fun parse(json: String): NitroTimelines {
      val root = JSONObject(json)
      val families = root.getJSONArray("families")
      return NitroTimelines(
        background = root.optStringOrNull("background"),
        families = List(families.length()) { NitroFamilyTimeline.parse(families.getJSONObject(it)) },
      )
    }
  }
}

internal class NitroFamilyTimeline(
  val family: String,
  val width: Float,
  val height: Float,
  val reloadPolicy: String,
  val reloadDate: Long?,
  val entries: List<NitroTimelineEntry>,
) {
  /** The last entry whose date has passed, or the first one before any has. */
  fun entry(now: Long): NitroTimelineEntry? = entries.lastOrNull { it.date <= now } ?: entries.firstOrNull()

  /** When the widget should redraw next: the next entry, or the reload date. */
  fun nextUpdate(now: Long): Long? {
    val next = entries.firstOrNull { it.date > now }?.date
    val reload = if (reloadPolicy == "after") reloadDate else null
    return listOfNotNull(next, reload).filter { it > now }.minOrNull()
  }

  companion object {
    fun parse(json: JSONObject): NitroFamilyTimeline {
      val entries = json.getJSONArray("entries")
      return NitroFamilyTimeline(
        family = json.getString("family"),
        width = json.getDouble("width").toFloat(),
        height = json.getDouble("height").toFloat(),
        reloadPolicy = json.getString("reloadPolicy"),
        reloadDate = if (json.isNull("reloadDate")) null else json.getDouble("reloadDate").toLong(),
        entries = List(entries.length()) { NitroTimelineEntry.parse(entries.getJSONObject(it)) },
      )
    }
  }
}

/** One entry: a SwiftUI node table, the same description iOS draws, which Glance translates. */
internal class NitroTimelineEntry(val date: Long, val url: String?, val nodes: JSONArray, val root: Int) {
  companion object {
    fun parse(json: JSONObject) = NitroTimelineEntry(
      date = json.getDouble("date").toLong(),
      url = json.optStringOrNull("url"),
      nodes = json.getJSONArray("nodes"),
      root = json.getInt("root"),
    )
  }
}

internal fun JSONObject.optStringOrNull(name: String): String? = if (isNull(name)) null else optString(name)

internal fun JSONObject.optDoubleOrNull(name: String): Double? = if (isNull(name) || !has(name)) null else optDouble(name)
