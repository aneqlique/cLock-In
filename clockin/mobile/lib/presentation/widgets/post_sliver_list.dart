import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/services/api_service.dart';
import 'comments_sheet.dart';
import 'dialogs.dart';
import 'diary_card.dart';

/// Post cards with working likes and comments, used by the Feed and profiles.
class PostSliverList extends StatefulWidget {
  final List<Map<String, dynamic>> posts;
  final String currentUserId;

  /// Called after the comments close, so counts can be refreshed.
  final VoidCallback onRefresh;

  const PostSliverList({super.key, required this.posts, required this.currentUserId, required this.onRefresh});

  @override
  State<PostSliverList> createState() => _PostSliverListState();
}

class _PostSliverListState extends State<PostSliverList> {
  // Optimistic like/unlike, reconciled with the server's response.
  Future<void> _toggleLike(Map<String, dynamic> post) async {
    final me = widget.currentUserId;
    final prevLikes = post['likes'];
    final prevLikedBy = post['likedBy'];
    final likedBy = prevLikedBy is List ? prevLikedBy.map((e) => e.toString()).toList() : <String>[];
    final wasLiked = likedBy.remove(me);
    if (!wasLiked) likedBy.add(me);
    setState(() {
      post['likedBy'] = likedBy;
      post['likes'] = ((prevLikes ?? 0) as num) + (wasLiked ? -1 : 1);
    });
    try {
      final prefs = await SharedPreferences.getInstance();
      final result = await ApiService.toggleLike(prefs.getString('token') ?? '', (post['_id'] ?? '').toString());
      if (!mounted) return;
      setState(() {
        post['likes'] = result['likes'];
        post['likedBy'] = result['likedBy'];
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        post['likes'] = prevLikes;
        post['likedBy'] = prevLikedBy;
      });
      showAppSnack(context, 'Failed to toggle like: ${friendlyError(e)}');
    }
  }

  Future<void> _showComments(Map<String, dynamic> post) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => CommentsSheet(postId: (post['_id'] ?? '').toString()),
    );
    if (mounted) widget.onRefresh();
  }

  @override
  Widget build(BuildContext context) {
    return SliverList.builder(
      itemCount: widget.posts.length,
      itemBuilder: (context, i) {
        final post = widget.posts[i];
        return DiaryCard(
          key: ValueKey(post['_id']),
          post: post,
          currentUserId: widget.currentUserId,
          onLike: () => _toggleLike(post),
          onComment: () => _showComments(post),
        );
      },
    );
  }
}
