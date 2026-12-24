import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:clockin/core/config/theme.dart';
import 'package:clockin/core/services/api_service.dart';
import 'package:clockin/core/state/data_sync.dart';
import 'package:clockin/presentation/widgets/avatar.dart';
import 'package:clockin/presentation/widgets/dialogs.dart';
import 'package:clockin/presentation/widgets/empty_state.dart';
import 'package:clockin/presentation/widgets/post_sliver_list.dart';
import 'package:clockin/presentation/widgets/skeleton.dart';

/// The Feed tab: everyone's public journal entries.
class DiarytlScreen extends StatefulWidget {
  const DiarytlScreen({super.key});

  @override
  State<DiarytlScreen> createState() => _DiarytlScreenState();
}

class _DiarytlScreenState extends State<DiarytlScreen> {
  List<Map<String, dynamic>> _posts = [];
  bool _loading = true;
  String? _error;
  String _currentUserId = '';
  DataSync? _sync;

  @override
  void initState() {
    super.initState();
    _fetchPosts();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_sync == null) {
      _sync = context.read<DataSync>();
      _sync!.addListener(_onSync);
    }
  }

  @override
  void dispose() {
    _sync?.removeListener(_onSync);
    super.dispose();
  }

  void _onSync() {
    if (_sync?.source != this) _fetchPosts(silent: true);
  }

  Future<void> _fetchPosts({bool silent = false}) async {
    if (!silent) {
      setState(() {
        _loading = true;
        _error = null;
      });
    }
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('token') ?? '';
      // The logged-in user's id is stored under 'id' by UserService.saveUserData.
      _currentUserId = prefs.getString('id') ?? '';
      final posts = await ApiService.getPosts(token);
      if (!mounted) return;
      setState(() {
        _error = null;
        _posts = posts.map((e) => (e as Map).cast<String, dynamic>()).toList();
      });
    } catch (e) {
      if (mounted && !silent) setState(() => _error = friendlyError(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(toolbarHeight: 0),
      body: RefreshIndicator(
        onRefresh: _fetchPosts,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverSafeArea(
              bottom: false,
              sliver: SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Feed', style: context.tt.headlineMedium),
                            Text(
                              'What everyone has been clocking',
                              style: context.tt.bodyMedium?.copyWith(color: cs.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                      const AppLogo(size: 30),
                    ],
                  ),
                ),
              ),
            ),
            if (_loading)
              SliverToBoxAdapter(child: _skeleton())
            else if (_error != null)
              SliverToBoxAdapter(
                child: EmptyState(
                  icon: Icons.cloud_off_rounded,
                  title: 'Couldn\'t load the feed',
                  message: _error,
                  actionLabel: 'Try again',
                  onAction: _fetchPosts,
                ),
              )
            else if (_posts.isEmpty)
              const SliverToBoxAdapter(
                child: EmptyState(
                  icon: Icons.dynamic_feed_rounded,
                  title: 'No public tasks yet',
                  message: 'Complete tasks and share them from your Journal to see them here.',
                ),
              )
            else
              PostSliverList(
                posts: _posts,
                currentUserId: _currentUserId,
                onRefresh: () => _fetchPosts(silent: true),
              ),
            SliverToBoxAdapter(child: SizedBox(height: MediaQuery.paddingOf(context).bottom + 24)),
          ],
        ),
      ),
    );
  }

  Widget _skeleton() {
    return Shimmer(
      child: Column(
        children: List.generate(
          2,
          (_) => Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                Row(children: [
                  SkeletonBox(height: 40, circle: true),
                  SizedBox(width: 10),
                  SkeletonBox(width: 120, height: 14),
                ]),
                SizedBox(height: 12),
                SkeletonBox(width: 200, height: 16),
                SizedBox(height: 12),
                SkeletonBox(height: 240, radius: AppRadius.md),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
