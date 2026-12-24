import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:timezone/timezone.dart' as tz;
import '../models/clock_task.dart';
import '../models/task_series.dart';
import '../utils/reminder_planner.dart';

/// Task reminders, scheduled on the device (no server push needed).
class NotificationService {
  static final _plugin = FlutterLocalNotificationsPlugin();
  static bool _ready = false;
  static Future<void> _queue = Future.value();

  static bool get _supported =>
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.iOS ||
          defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.macOS);

  // Permission is asked for later, when the user first turns a reminder on.
  static const _darwinInit = DarwinInitializationSettings(
    requestAlertPermission: false,
    requestBadgePermission: false,
    requestSoundPermission: false,
  );

  static Future<void> _ensureReady() async {
    if (_ready) return;
    await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: _darwinInit,
        macOS: _darwinInit,
      ),
    );
    _ready = true;
  }

  /// Asks for permission (the system shows its prompt only once).
  /// False means the user has notifications turned off.
  static Future<bool> requestPermission() async {
    if (!_supported) return false;
    try {
      await _ensureReady();
      final granted = switch (defaultTargetPlatform) {
        TargetPlatform.iOS => await _plugin
            .resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>()
            ?.requestPermissions(alert: true, sound: true),
        TargetPlatform.macOS => await _plugin
            .resolvePlatformSpecificImplementation<MacOSFlutterLocalNotificationsPlugin>()
            ?.requestPermissions(alert: true, sound: true),
        _ => await _plugin
            .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
            ?.requestNotificationsPermission(),
      };
      return granted ?? false;
    } catch (e) {
      debugPrint('Reminder permission failed: $e');
      return false;
    }
  }

  /// Replaces every scheduled reminder with the current set.
  static Future<void> syncReminders(List<ClockTask> tasks, List<TaskSeries> series) => _enqueue(() async {
        await _plugin.cancelAll();
        if (!await _remindersOn()) return;
        final planned = planReminders(tasks: tasks, series: series, now: DateTime.now());
        for (final (i, r) in planned.indexed) {
          final left = r.minutesBefore == 60 ? '1 hour' : '${r.minutesBefore} minutes';
          await _plugin.zonedSchedule(
            id: i,
            title: r.title,
            body: '$left left on the clock',
            scheduledDate: tz.TZDateTime.from(r.at, tz.UTC),
            notificationDetails: const NotificationDetails(
              android: AndroidNotificationDetails(
                'task_reminders',
                'Task reminders',
                channelDescription: 'Reminders before your tasks end',
                importance: Importance.high,
                priority: Priority.high,
              ),
              iOS: DarwinNotificationDetails(),
              macOS: DarwinNotificationDetails(),
            ),
            androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
          );
        }
      });

  /// Used on logout, so the next person doesn't get these reminders.
  static Future<void> cancelAll() => _enqueue(_plugin.cancelAll);

  // One at a time, so overlapping refreshes can't mix their reminders.
  static Future<void> _enqueue(Future<void> Function() job) {
    if (!_supported) return Future.value();
    return _queue = _queue.then((_) async {
      try {
        await _ensureReady();
        await job();
      } catch (e) {
        debugPrint('Reminders failed: $e');
      }
    });
  }

  // The switches on the Settings page.
  static Future<bool> _remindersOn() async {
    final prefs = await SharedPreferences.getInstance();
    if ((prefs.getString('token') ?? '').isEmpty) return false;
    try {
      final s = jsonDecode(prefs.getString('notificationSettings') ?? '{}');
      return s is! Map || (s['enabled'] != false && s['taskReminders'] != false);
    } catch (_) {
      return true;
    }
  }
}
