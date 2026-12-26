package com.aneqlique.clockin.digital

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.style.StrikethroughSpan
import android.text.style.StyleSpan
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

private const val STORE = "digital_clock"
private const val TIMELINE = "timeline"
private const val WIDE_FROM = 230 // dp
private val ROWS = listOf(R.id.row1, R.id.row2, R.id.row3, R.id.row4, R.id.row5, R.id.row6)

/** The time ticks by itself. The tasks change with the timeline, using an alarm for the next change. */
class DigitalClockWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = refresh(context, manager, ids)

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
    refresh(context, manager, intArrayOf(id))

  override fun onDisabled(context: Context) = alarms(context).cancel(nextChange(context, IntArray(0)))

  companion object {
    fun save(context: Context, timeline: String) {
      context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString(TIMELINE, timeline).apply()
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, DigitalClockWidget::class.java))
      if (ids.isNotEmpty()) refresh(context, manager, ids)
    }

    private fun refresh(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val saved = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(TIMELINE, null)
      val timeline = JSONArray(saved ?: "[]").let { list -> List(list.length()) { list.getJSONObject(it) } }
      val now = System.currentTimeMillis()
      val entry = timeline.lastOrNull { it.getLong("at") <= now }
      for (id in ids) manager.updateAppWidget(id, draw(context, entry, manager.getAppWidgetOptions(id)))

      val all = manager.getAppWidgetIds(ComponentName(context, DigitalClockWidget::class.java))
      val next = timeline.firstOrNull { it.getLong("at") > now }
      // Not exact to the second, which would need a permission
      if (next != null) alarms(context).set(AlarmManager.RTC, next.getLong("at"), nextChange(context, all))
    }

    private fun draw(context: Context, entry: JSONObject?, options: Bundle): RemoteViews {
      val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250)
      val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110)
      val wide = width >= WIDE_FROM
      val views = RemoteViews(context.packageName, if (wide) R.layout.digital_clock_wide else R.layout.digital_clock_tall)

      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launch != null) {
        views.setOnClickPendingIntent(R.id.page, PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
      }

      val use24h = entry?.optBoolean("use24h") ?: false
      for (setter in listOf("setFormat12Hour", "setFormat24Hour")) {
        views.setCharSequence(R.id.time, setter, if (use24h) "HH:mm" else "h:mm")
        views.setCharSequence(R.id.half, setter, if (use24h) "" else "a")
      }

      val items = entry?.optJSONArray("items")?.let { list -> List(list.length()) { list.getJSONObject(it) } } ?: emptyList()
      val total = entry?.optInt("total") ?: 0
      val first = items.firstOrNull()?.takeIf { !it.getBoolean("done") }
      val current = first?.takeIf { it.getBoolean("now") }
      views.setTextViewText(
        R.id.task,
        first?.getString("title") ?: context.getString(if (total > 0) R.string.digital_clock_all_done else R.string.digital_clock_nothing)
      )
      views.setTextViewText(
        R.id.when_,
        when {
          current != null -> context.getString(R.string.digital_clock_until, current.getString("until"))
          first != null -> context.getString(R.string.digital_clock_next, first.getString("time"))
          total > 0 -> context.getString(R.string.digital_clock_count, entry?.optInt("done") ?: 0, total)
          else -> context.getString(R.string.digital_clock_plan)
        }
      )

      // Beside the clock the list has all tasks; below it, the first one is already there
      val listed = if (wide || first == null) items else items.drop(1)
      val room = (if (wide) (height - 28) / 24 else (height - 150) / 24).coerceIn(0, ROWS.size)
      ROWS.forEachIndexed { i, row ->
        val item = listed.getOrNull(i)?.takeIf { i < room }
        views.setViewVisibility(row, if (item == null) View.GONE else View.VISIBLE)
        if (item == null) return@forEachIndexed
        val done = item.getBoolean("done")
        val now = item.getBoolean("now")
        val title = SpannableString(item.getString("title"))
        if (done) title.setSpan(StrikethroughSpan(), 0, title.length, 0)
        if (now) title.setSpan(StyleSpan(Typeface.BOLD), 0, title.length, 0)
        views.setTextViewText(row, title)
        val mark = if (done) R.drawable.digital_clock_done else if (now) R.drawable.digital_clock_now else R.drawable.digital_clock_open
        views.setTextViewCompoundDrawablesRelative(row, mark, 0, 0, 0)
        val color = if (done) R.color.digital_clock_quiet else R.color.digital_clock_ink
        // By name, so it follows the phone between light and dark
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) views.setColor(row, "setTextColor", color)
        else views.setTextColor(row, context.getColor(color))
      }
      if (wide) views.setViewVisibility(R.id.list, if (items.isEmpty()) View.GONE else View.VISIBLE)
      return views
    }

    private fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    private fun nextChange(context: Context, ids: IntArray): PendingIntent {
      val intent = Intent(context, DigitalClockWidget::class.java)
        .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
        .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
      return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
