import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/config/theme.dart';
import '../../core/services/api_service.dart';
import '../../core/utils/date_utils.dart';
import 'avatar.dart';
import 'dialogs.dart';
import 'empty_state.dart';

/// Comments for a post, with a sticky input bar.
class CommentsSheet extends StatefulWidget {
  final String postId;
  const CommentsSheet({super.key, required this.postId});

  @override
  State<CommentsSheet> createState() => _CommentsSheetState();
}

class _CommentsSheetState extends State<CommentsSheet> {
  List<Map<String, dynamic>> _comments = [];
  bool _loading = true;
  bool _sending = false;
  final TextEditingController _commentCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _commentCtrl.addListener(() => setState(() {}));
    _fetchComments();
  }

  @override
  void dispose() {
    _commentCtrl.dispose();
    super.dispose();
  }

  Future<String> _token() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token') ?? '';
  }

  Future<void> _fetchComments() async {
    try {
      final comments = await ApiService.getComments(await _token(), widget.postId);
      if (!mounted) return;
      setState(() => _comments = comments.map((e) => (e as Map).cast<String, dynamic>()).toList());
    } catch (e) {
      if (mounted) showAppSnack(context, 'Failed to load comments: ${friendlyError(e)}');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _addComment() async {
    final comment = _commentCtrl.text.trim();
    if (comment.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      final res = await ApiService.addComment(await _token(), widget.postId, comment);
      _commentCtrl.clear();
      final list = res['comments'];
      if (list is List && mounted) {
        setState(() => _comments = list.map((e) => (e as Map).cast<String, dynamic>()).toList());
      } else {
        await _fetchComments();
      }
    } catch (e) {
      if (mounted) showAppSnack(context, 'Failed to add comment: ${friendlyError(e)}');
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final media = MediaQuery.of(context);
    final canSend = _commentCtrl.text.trim().isNotEmpty && !_sending;
    return SizedBox(
      height: media.size.height * 0.72,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
            child: Row(
              children: [
                Text('Comments', style: context.tt.titleLarge),
                const SizedBox(width: 8),
                if (!_loading) Text('${_comments.length}', style: context.tt.titleMedium?.copyWith(color: cs.onSurfaceVariant)),
              ],
            ),
          ),
          const Divider(),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _comments.isEmpty
                    ? const Center(
                        child: EmptyState(
                          icon: Icons.chat_bubble_outline_rounded,
                          title: 'No comments yet',
                          message: 'Be the first to comment!',
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                        itemCount: _comments.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 14),
                        itemBuilder: (context, i) {
                          final c = _comments[i];
                          final username = (c['username'] ?? 'User').toString();
                          return Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Avatar(imageUrl: (c['profilePicture'] ?? '').toString(), name: username, radius: 17),
                              const SizedBox(width: 10),
                              Flexible(
                                child: Container(
                                  padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
                                  decoration: BoxDecoration(
                                    color: cs.surfaceContainerHigh,
                                    borderRadius: const BorderRadius.only(
                                      topRight: Radius.circular(16),
                                      bottomLeft: Radius.circular(16),
                                      bottomRight: Radius.circular(16),
                                      topLeft: Radius.circular(4),
                                    ),
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text(username, style: context.tt.labelLarge),
                                          const SizedBox(width: 6),
                                          Text(
                                            timeAgo((c['createdAt'] ?? '').toString()),
                                            style: context.tt.labelSmall?.copyWith(color: cs.onSurfaceVariant),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 2),
                                      Text((c['comment'] ?? '').toString(), style: context.tt.bodyMedium),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          );
                        },
                      ),
          ),
          Container(
            padding: EdgeInsets.fromLTRB(16, 8, 8, 8 + media.viewInsets.bottom),
            decoration: BoxDecoration(border: Border(top: BorderSide(color: cs.outlineVariant))),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _commentCtrl,
                      textCapitalization: TextCapitalization.sentences,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _addComment(),
                      minLines: 1,
                      maxLines: 4,
                      decoration: InputDecoration(
                        hintText: 'Add a comment…',
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide(color: cs.outlineVariant)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide(color: cs.outlineVariant)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide(color: cs.primary)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  IconButton.filled(
                    tooltip: 'Send',
                    onPressed: canSend ? _addComment : null,
                    style: IconButton.styleFrom(backgroundColor: cs.primary, foregroundColor: cs.onPrimary),
                    icon: _sending
                        ? SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: cs.onPrimary))
                        : const Icon(Icons.arrow_upward_rounded),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
