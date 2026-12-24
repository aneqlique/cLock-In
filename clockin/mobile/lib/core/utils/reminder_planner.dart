import '../models/clock_task.dart';
import '../models/task_series.dart';
import 'date_utils.dart';

class PlannedReminder {
  final String title;
  final int minutesBefore;
  final DateTime at;
  const PlannedReminder(this.title, this.minutesBefore, this.at);
}

/// Works out the upcoming reminders: today's unfinished tasks, plus the next
/// [daysAhead] days of repeating tasks so they still fire if the app isn't opened.
/// iOS keeps at most 64 scheduled notifications, hence [limit].
List<PlannedReminder> planReminders({
  required Iterable<ClockTask> tasks,
  required Iterable<TaskSeries> series,
  required DateTime now,
  int daysAhead = 14,
  int limit = 60,
}) {
  final out = <PlannedReminder>[];
  void add(String title, DateTime end, int minutes) {
    final at = end.subtract(Duration(minutes: minutes));
    if (at.isAfter(now)) out.add(PlannedReminder(title, minutes, at));
  }

  for (final t in tasks) {
    if (t.alarmEnabled && !t.isCompleted) add(t.title, t.end, t.alarmMinutes);
  }
  // Days that already have their own task are covered above.
  final created = {for (final t in tasks) if (t.seriesId != null) '${t.seriesId}|${dateKey(t.start)}'};
  for (final s in series.where((s) => s.alarmEnabled)) {
    for (var i = 1; i <= daysAhead; i++) {
      final day = DateTime(now.year, now.month, now.day + i);
      if (s.occursOn(day) && !created.contains('${s.id}|${dateKey(day)}')) {
        add(s.title, s.endOn(day), s.alarmMinutes);
      }
    }
  }
  out.sort((a, b) => a.at.compareTo(b.at));
  return out.take(limit).toList();
}
