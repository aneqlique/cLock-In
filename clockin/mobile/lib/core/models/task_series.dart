import '../utils/date_utils.dart';

const _minutesPerDay = 1440;
const _minutesPerWeek = 7 * _minutesPerDay;

/// Which days a task repeats on (1 = Monday … 7 = Sunday) and until when.
class RepeatRule {
  final Set<int> days;
  final DateTime? endDate;
  const RepeatRule({required this.days, this.endDate});

  static const everyDay = {1, 2, 3, 4, 5, 6, 7};
  static const weekdays = {1, 2, 3, 4, 5};
  static const weekend = {6, 7};

  static bool sameDays(Set<int> a, Set<int> b) => a.length == b.length && a.containsAll(b);

  bool matches(RepeatRule other) =>
      sameDays(days, other.days) &&
      (endDate == null ? other.endDate == null : other.endDate != null && isSameDay(endDate!, other.endDate!));

  /// "Every day", "Weekdays", "Mon, Wed"
  String get label {
    if (sameDays(days, everyDay)) return 'Every day';
    if (sameDays(days, weekdays)) return 'Weekdays';
    if (sameDays(days, weekend)) return 'Weekends';
    return (days.toList()..sort()).map(weekdayName).join(', ');
  }

  Map<String, dynamic> toApi() => {
        'days': days.toList()..sort(),
        'endDate': endDate == null ? null : dateKey(endDate!),
      };
}

/// The saved rule behind a repeating task. The backend creates each day's task from it.
class TaskSeries {
  final String id;
  final String title;
  final String category;
  final RepeatRule rule;
  final DateTime startDate;
  final int startMinute;
  final int durationMinutes;
  final Set<String> skipDates;
  final bool alarmEnabled;
  final int alarmMinutes;

  const TaskSeries({
    required this.id,
    required this.title,
    required this.category,
    required this.rule,
    required this.startDate,
    required this.startMinute,
    required this.durationMinutes,
    this.skipDates = const {},
    this.alarmEnabled = false,
    this.alarmMinutes = 10,
  });

  static TaskSeries? fromApi(Map<String, dynamic> m) {
    final parts = (m['timeRange'] ?? '').toString().split('-');
    final startDate = parseDateKey(m['startDate']);
    if (parts.length != 2 || startDate == null) return null;
    final s = parseHHmm(parts[0]);
    final e = parseHHmm(parts[1]);
    if (s == null || e == null) return null;
    final startMinute = s.hour * 60 + s.minute;
    final length = (e.hour * 60 + e.minute - startMinute) % _minutesPerDay;
    final alarm = m['alarm'] is Map ? m['alarm'] as Map : const {};
    return TaskSeries(
      id: (m['_id'] ?? '').toString(),
      title: (m['taskTitle'] ?? '').toString(),
      category: (m['category'] ?? 'self').toString(),
      rule: RepeatRule(
        days: (m['days'] is List ? m['days'] as List : const []).whereType<num>().map((d) => d.toInt()).toSet(),
        endDate: parseDateKey(m['endDate']),
      ),
      startDate: startDate,
      startMinute: startMinute,
      durationMinutes: length == 0 ? _minutesPerDay : length,
      skipDates: (m['skipDates'] is List ? m['skipDates'] as List : const []).map((d) => d.toString()).toSet(),
      alarmEnabled: alarm['enabled'] == true,
      alarmMinutes: alarm['minutesBefore'] is num ? (alarm['minutesBefore'] as num).toInt() : 10,
    );
  }

  bool hasEnded(DateTime now) =>
      rule.endDate != null && rule.endDate!.isBefore(DateTime(now.year, now.month, now.day));

  bool occursOn(DateTime day) {
    final d = DateTime(day.year, day.month, day.day);
    return rule.days.contains(d.weekday) &&
        !d.isBefore(startDate) &&
        (rule.endDate == null || !d.isAfter(rule.endDate!)) &&
        !skipDates.contains(dateKey(d));
  }

  DateTime endOn(DateTime day) => DateTime(day.year, day.month, day.day, 0, startMinute + durationMinutes);

  /// Whether a task repeating on [days] at this time would ever share a slot with this one.
  bool overlaps(Set<int> days, int otherStart, int otherDuration) {
    for (final a in rule.days) {
      for (final b in days) {
        final from = a * _minutesPerDay + startMinute;
        final otherFrom = b * _minutesPerDay + otherStart;
        // Distance around the week, so Sunday night meets Monday morning.
        if ((otherFrom - from) % _minutesPerWeek < durationMinutes ||
            (from - otherFrom) % _minutesPerWeek < otherDuration) {
          return true;
        }
      }
    }
    return false;
  }
}
