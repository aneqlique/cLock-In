import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/config/theme.dart';
import '../../../core/services/notifications_service.dart';
import '../../../core/services/user_service.dart';
import '../../../core/state/app_settings.dart';
import '../../../core/state/category_controller.dart';
import '../../../core/state/data_sync.dart';
import '../../../core/state/theme_controller.dart';
import '../../widgets/dialogs.dart';
import '../profile/edit_profile_sheet.dart';
import 'categories_screen.dart';

/// Opened from the gear on the Profile tab.
class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _isPrivate = false;
  bool _notificationsEnabled = true;
  bool _taskReminders = true;
  bool _socialInteractions = true;
  String _ringtone = 'default';

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  Future<void> _loadUser() async {
    final user = await UserService().getUserData();
    if (!mounted) return;
    setState(() {
      _isPrivate = user['isPrivate'] == true;
      final notif = user['notificationSettings'];
      if (notif is Map) {
        _notificationsEnabled = notif['enabled'] ?? true;
        _taskReminders = notif['taskReminders'] ?? true;
        _socialInteractions = notif['socialInteractions'] ?? true;
        _ringtone = notif['ringtone'] ?? 'default';
      }
    });
  }

  Future<void> _setPrivate(bool value) async {
    final sync = context.read<DataSync>();
    setState(() => _isPrivate = value);
    try {
      await UserService().updateCurrentUser({'isPrivate': value});
      sync.bump(this);
    } catch (e) {
      if (!mounted) return;
      setState(() => _isPrivate = !value);
      showAppSnack(context, 'Failed to update: ${friendlyError(e)}');
    }
  }

  Future<void> _updateNotifications({bool? enabled, bool? reminders, bool? social, String? ringtone}) async {
    final sync = context.read<DataSync>();
    setState(() {
      _notificationsEnabled = enabled ?? _notificationsEnabled;
      _taskReminders = reminders ?? _taskReminders;
      _socialInteractions = social ?? _socialInteractions;
      _ringtone = ringtone ?? _ringtone;
    });
    try {
      await UserService().updateCurrentUser({
        'notificationSettings': {
          'enabled': _notificationsEnabled,
          'taskReminders': _taskReminders,
          'socialInteractions': _socialInteractions,
          'ringtone': _ringtone,
        },
      });
      sync.bump(this); // the Clock tab reschedules reminders
    } catch (e) {
      if (mounted) showAppSnack(context, 'Failed to update: ${friendlyError(e)}');
    }
  }

  Future<void> _logout() async {
    final ok = await showConfirmDialog(
      context,
      title: 'Log out?',
      message: 'You can log back in any time with your username and password.',
      confirmLabel: 'Log out',
    );
    if (!ok || !mounted) return;
    final categories = context.read<CategoryController>();
    await UserService().logout();
    await NotificationService.cancelAll();
    categories.reset();
    if (!mounted) return;
    Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
  }

  @override
  Widget build(BuildContext context) {
    final themeController = context.watch<ThemeController>();
    final settings = context.watch<AppSettings>();
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: EdgeInsets.fromLTRB(16, 8, 16, MediaQuery.paddingOf(context).bottom + 24),
        children: [
          _section('Account', [
            ListTile(
              leading: const Icon(Icons.badge_outlined),
              title: const Text('Edit profile'),
              subtitle: const Text('Photo, name, username, bio and email'),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => showEditProfileSheet(context),
            ),
            ListTile(
              leading: const Icon(Icons.category_outlined),
              title: const Text('Categories'),
              subtitle: Text('${context.watch<CategoryController>().items.length} categories'),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CategoriesScreen())),
            ),
          ]),
          _section('Appearance', [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Theme', style: context.tt.bodyLarge?.copyWith(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: SegmentedButton<String>(
                      showSelectedIcon: false,
                      segments: const [
                        ButtonSegment(value: 'light', icon: Icon(Icons.light_mode_outlined), label: Text('Light')),
                        ButtonSegment(value: 'dark', icon: Icon(Icons.dark_mode_outlined), label: Text('Dark')),
                        ButtonSegment(
                          value: 'system',
                          icon: Icon(Icons.brightness_auto_outlined),
                          label: Text('System'),
                        ),
                      ],
                      selected: {themeController.modeName},
                      onSelectionChanged: (s) => themeController.setMode(s.first),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text('Time format', style: context.tt.bodyLarge?.copyWith(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    child: SegmentedButton<String>(
                      showSelectedIcon: false,
                      segments: const [
                        ButtonSegment(value: '12h', label: Text('12-hour  ·  2:30 PM')),
                        ButtonSegment(value: '24h', label: Text('24-hour  ·  14:30')),
                      ],
                      selected: {settings.timeFormat},
                      onSelectionChanged: (s) => settings.setTimeFormat(s.first),
                    ),
                  ),
                ],
              ),
            ),
          ]),
          _section('Notifications', [
            SwitchListTile(
              secondary: const Icon(Icons.notifications_outlined),
              title: const Text('Enable notifications'),
              subtitle: const Text('Receive all notifications'),
              value: _notificationsEnabled,
              onChanged: (v) => _updateNotifications(enabled: v),
            ),
            SwitchListTile(
              secondary: const Icon(Icons.alarm_outlined),
              title: const Text('Task reminders'),
              subtitle: const Text('Get notified before tasks end'),
              value: _taskReminders,
              onChanged: _notificationsEnabled ? (v) => _updateNotifications(reminders: v) : null,
            ),
            SwitchListTile(
              secondary: const Icon(Icons.favorite_border_rounded),
              title: const Text('Social interactions'),
              subtitle: const Text('Likes and comments on your posts'),
              value: _socialInteractions,
              onChanged: _notificationsEnabled ? (v) => _updateNotifications(social: v) : null,
            ),
            ListTile(
              enabled: _notificationsEnabled,
              leading: const Icon(Icons.music_note_outlined),
              title: const Text('Ringtone'),
              subtitle: Text(_ringtoneLabel(_ringtone)),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: _showRingtonePicker,
            ),
          ]),
          _section('Privacy', [
            SwitchListTile(
              secondary: Icon(_isPrivate ? Icons.lock_outline_rounded : Icons.public_rounded),
              title: const Text('Private account'),
              subtitle: Text(_isPrivate ? 'Only you can see your posts' : 'Everyone can see your posts'),
              value: _isPrivate,
              onChanged: _setPrivate,
            ),
          ]),
          _section('', [
            ListTile(
              leading: Icon(Icons.logout_rounded, color: cs.error),
              title: Text('Log out', style: TextStyle(color: cs.error)),
              onTap: _logout,
            ),
          ]),
          const SizedBox(height: 8),
          Center(
            child: Text('cLock-In · v1.0.0', style: context.tt.bodySmall?.copyWith(color: cs.onSurfaceVariant)),
          ),
        ],
      ),
    );
  }

  Widget _section(String title, List<Widget> children) {
    final cs = context.cs;
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (title.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(left: 8, bottom: 8),
              child: Text(
                title.toUpperCase(),
                style: context.tt.labelMedium?.copyWith(color: cs.onSurfaceVariant, letterSpacing: 1),
              ),
            ),
          Material(
            color: cs.surfaceContainerLow,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppRadius.lg - 4),
              side: BorderSide(color: cs.outlineVariant),
            ),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                for (var i = 0; i < children.length; i++) ...[if (i > 0) const Divider(indent: 56), children[i]],
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _ringtoneLabel(String v) => v.isEmpty ? 'Default' : v[0].toUpperCase() + v.substring(1);

  void _showRingtonePicker() {
    const options = ['default', 'chime', 'bell', 'ding'];
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text('Select ringtone', style: ctx.tt.titleLarge),
            ),
            for (final o in options)
              ListTile(
                leading: Icon(
                  o == _ringtone ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                  color: o == _ringtone ? ctx.cs.primary : null,
                ),
                title: Text(_ringtoneLabel(o)),
                onTap: () {
                  Navigator.pop(ctx);
                  _updateNotifications(ringtone: o);
                },
              ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }
}
