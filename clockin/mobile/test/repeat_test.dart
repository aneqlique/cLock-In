import 'package:clockin/core/models/clock_task.dart';
import 'package:clockin/core/models/task_series.dart';
import 'package:clockin/core/utils/reminder_planner.dart';
import 'package:flutter_test/flutter_test.dart';

// 2026-01-05 is a Monday.
Map<String, dynamic> series([Map<String, dynamic> extra = const {}]) => {
      '_id': 's1',
      'taskTitle': 'Read',
      'timeRange': '09:00-10:00',
      'days': [1, 2, 3, 4, 5],
      'startDate': '2026-01-05',
      'alarm': {'enabled': true, 'minutesBefore': 10},
      ...extra,
    };

void main() {
  test('occursOn follows days, dates and skipped days', () {
    final s = TaskSeries.fromApi(series({
      'endDate': '2026-01-13',
      'skipDates': ['2026-01-07'],
    }))!;
    expect(s.occursOn(DateTime(2026, 1, 5, 23)), isTrue);
    expect(s.occursOn(DateTime(2026, 1, 7)), isFalse);
    expect(s.occursOn(DateTime(2026, 1, 10)), isFalse);
    expect(s.occursOn(DateTime(2026, 1, 13)), isTrue);
    expect(s.occursOn(DateTime(2026, 1, 14)), isFalse);
    expect(s.hasEnded(DateTime(2026, 1, 13, 12)), isFalse);
    expect(s.hasEnded(DateTime(2026, 1, 14)), isTrue);
  });

  test('overlaps only on shared days, including past midnight and week end', () {
    final s = TaskSeries.fromApi(series())!;
    expect(s.overlaps({1}, 9 * 60 + 30, 60), isTrue);
    expect(s.overlaps({1}, 10 * 60, 60), isFalse);
    expect(s.overlaps({6, 7}, 9 * 60, 60), isFalse);
    final sundayNight = TaskSeries.fromApi(series({
      'days': [7],
      'timeRange': '23:00-01:00',
    }))!;
    expect(sundayNight.overlaps({1}, 30, 30), isTrue);
    expect(sundayNight.overlaps({2}, 30, 30), isFalse);
  });

  test('labels', () {
    expect(const RepeatRule(days: RepeatRule.everyDay).label, 'Every day');
    expect(const RepeatRule(days: {5, 1}).label, 'Mon, Fri');
  });

  test('a task uses its own date rather than the day it was created', () {
    final t = ClockTask.fromApi({
      '_id': 't',
      'series': 's1',
      'date': '2026-01-06',
      'timeRange': '09:00-10:00',
      'createdAt': '2026-01-01T00:00:00Z',
    })!;
    expect(t.start, DateTime(2026, 1, 6, 9));
    expect(t.isRecurring, isTrue);
  });

  test('reminders cover open tasks and coming repeat days, without doubles', () {
    final now = DateTime(2026, 1, 5, 8);
    ClockTask task(String id, String date, String status) => ClockTask.fromApi({
          ...series(),
          '_id': id,
          'series': 's1',
          'date': date,
          'status': status,
        })!;
    final rules = [TaskSeries.fromApi(series())!];

    final open = planReminders(tasks: [task('a', '2026-01-05', 'pending')], series: rules, now: now, daysAhead: 7);
    expect(open.first.at, DateTime(2026, 1, 5, 9, 50));
    expect(open.length, 6); // today + Tue–Fri + next Monday

    final done = planReminders(tasks: [task('a', '2026-01-05', 'completed')], series: rules, now: now, daysAhead: 7);
    expect(done.length, 5);

    expect(planReminders(tasks: [], series: rules, now: now, daysAhead: 365).length, 60);
  });
}
