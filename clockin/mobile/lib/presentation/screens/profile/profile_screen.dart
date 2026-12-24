import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/config/theme.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/user_service.dart';
import '../../../core/state/data_sync.dart';
import '../../widgets/avatar.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/dialogs.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/post_sliver_list.dart';
import '../settings/settings_screen.dart';
import 'edit_profile_sheet.dart';

/// The Profile tab: who you are and what you've shared. Settings live behind the gear.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Map<String, dynamic> _user = const {};
  List<Map<String, dynamic>> _posts = [];
  int _entries = 0;
  bool _loading = true;
  String? _error;
  DataSync? _sync;

  String _field(String key) => (_user[key] ?? '').toString();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_sync == null) {
      _sync = context.read<DataSync>();
      _sync!.addListener(_load);
    }
  }

  @override
  void dispose() {
    _sync?.removeListener(_load);
    super.dispose();
  }

  Future<void> _load() async {
    final service = UserService();
    var user = await service.getUserData();
    if ((user['id'] as String).isEmpty || (user['username'] as String).isEmpty) {
      try {
        await service.fetchAndCacheCurrentUser();
      } catch (_) {}
      user = await service.getUserData();
    }
    if (!mounted) return;
    setState(() => _user = user);

    final token = _field('token');
    final id = _field('id');
    if (token.isEmpty || id.isEmpty) return setState(() => _loading = false);
    try {
      // Journal entries = completed tasks
      final (tasks, posts) = await (ApiService.getTasks(token), ApiService.getPosts(token, userId: id)).wait;
      if (!mounted) return;
      setState(() {
        _error = null;
        _entries = tasks.whereType<Map>().where((t) => t['status'] == 'completed').length;
        _posts = posts.whereType<Map>().map((p) => p.cast<String, dynamic>()).toList();
      });
    } on ParallelWaitError catch (e) {
      final (tasksError, postsError) = e.errors as (AsyncError?, AsyncError?);
      if (mounted) setState(() => _error = friendlyError((postsError ?? tasksError)!.error));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _refresh() async {
    try {
      await UserService().fetchAndCacheCurrentUser();
    } catch (_) {}
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(toolbarHeight: 0),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverSafeArea(
              bottom: false,
              sliver: SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                sliver: SliverList.list(
                  children: [
                    Row(
                      children: [
                        const SizedBox(width: 4),
                        Expanded(child: Text('Profile', style: context.tt.headlineMedium)),
                        IconButton(
                          tooltip: 'Settings',
                          icon: const Icon(Icons.settings_outlined),
                          onPressed: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => const SettingsScreen()),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    _header(),
                    const SizedBox(height: 24),
                    Padding(
                      padding: const EdgeInsets.only(left: 4, bottom: 6),
                      child: Text('Posts', style: context.tt.titleLarge),
                    ),
                  ],
                ),
              ),
            ),
            if (_loading)
              const SliverToBoxAdapter(
                child: Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator())),
              )
            else if (_error != null && _posts.isEmpty)
              SliverToBoxAdapter(
                child: EmptyState(
                  icon: Icons.cloud_off_rounded,
                  title: 'Couldn\'t load your posts',
                  message: _error,
                  actionLabel: 'Try again',
                  onAction: _refresh,
                ),
              )
            else if (_posts.isEmpty)
              const SliverToBoxAdapter(
                child: EmptyState(
                  icon: Icons.auto_awesome_outlined,
                  title: 'Nothing shared yet',
                  message: 'Share an entry from your Journal and it will show up here.',
                ),
              )
            else
              PostSliverList(posts: _posts, currentUserId: _field('id'), onRefresh: _load),
            SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).bottom + 24)),
          ],
        ),
      ),
    );
  }

  Widget _header() {
    final cs = context.cs;
    final name = '${_field('firstName')} ${_field('lastName')}'.trim();
    final username = _field('username');
    final bio = _field('bio');
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: cs.surfaceContainerLow,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: cs.outlineVariant),
      ),
      child: Column(
        children: [
          Avatar(imageUrl: _field('profilePicture'), name: name.isEmpty ? username : name, radius: 48),
          const SizedBox(height: 14),
          Text(name.isEmpty ? 'Your name' : name, style: context.tt.titleLarge, textAlign: TextAlign.center),
          if (username.isNotEmpty)
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_user['isPrivate'] == true) ...[
                  Icon(Icons.lock_outline_rounded, size: 14, color: cs.onSurfaceVariant, semanticLabel: 'Private account'),
                  const SizedBox(width: 4),
                ],
                Flexible(
                  child: Text('@$username', style: context.tt.bodyMedium?.copyWith(color: cs.onSurfaceVariant)),
                ),
              ],
            ),
          if (bio.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(bio, style: context.tt.bodyMedium, textAlign: TextAlign.center),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(child: _stat('$_entries', 'Journal entries')),
              Container(width: 1, height: 32, color: cs.outlineVariant),
              Expanded(child: _stat('${_posts.length}', 'Posts')),
            ],
          ),
          const SizedBox(height: 16),
          AppButton(
            label: 'Edit profile',
            variant: AppButtonVariant.secondary,
            onPressed: () => showEditProfileSheet(context),
          ),
        ],
      ),
    );
  }

  Widget _stat(String value, String label) => Column(
        children: [
          Text(value, style: context.tt.titleLarge),
          Text(label, style: context.tt.bodySmall?.copyWith(color: context.cs.onSurfaceVariant)),
        ],
      );
}
