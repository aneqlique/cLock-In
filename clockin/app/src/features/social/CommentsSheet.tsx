import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { CircleButton } from '@/components/buttons';
import { EmptyState, toast } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { timeAgo } from '@/lib/dates';
import type { Comment } from '@/lib/types';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { usePatchPost } from './posts';
import { ReportSheet } from './ReportSheet';
import { useLast } from './useLast';

const MAX_LENGTH = 1000;

/** Comments on a post. Null `postId` means closed. */
export function CommentsSheet({ postId, onClose }: { postId: string | null; onClose: () => void }) {
  const id = useLast(postId);
  const [reporting, setReporting] = useState<Comment | null>(null);
  const { data } = useQuery<Comment[]>({ queryKey: ['comments', id], enabled: false, queryFn: () => api.comments(id!) });
  return (
    <Sheet
      visible={postId !== null}
      onClose={onClose}
      title={data?.length ? `Comments (${data.length})` : 'Comments'}
      scroll={false}
      footer={id && <Composer key={id} postId={id} />}
    >
      {id && <CommentList postId={id} onReport={setReporting} />}
      {/* Inside, because iOS can't open a sheet next to another one */}
      <ReportSheet target={id && reporting ? { kind: 'comment', id: reporting._id, postId: id } : null} onClose={() => setReporting(null)} />
    </Sheet>
  );
}

function CommentList({ postId, onReport }: { postId: string; onReport: (comment: Comment) => void }) {
  const { c } = useTheme();
  const { _id: me } = useUser();
  const patchPost = usePatchPost();
  const list = useRef<FlatList<Comment>>(null);
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['comments', postId],
    queryFn: () => api.comments(postId),
    staleTime: 0,
  });

  // Keep the count on the card right.
  useEffect(() => {
    if (data) patchPost(postId, { comments: data });
  }, [data, patchPost, postId]);

  const count = data?.length ?? 0;
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!data) return;
    if (seen.current !== null && count > seen.current) list.current?.scrollToEnd({ animated: true });
    seen.current = count;
  }, [count, data]);

  if (isPending) return <ActivityIndicator color={c.textMuted} style={{ flex: 1 }} />;
  if (!data) {
    return <EmptyState icon="cloud-off" title="Couldn't load the comments" message={errorMessage(error)} actionLabel="Try again" onAction={() => void refetch()} />;
  }
  return (
    <FlatList
      ref={list}
      data={data}
      keyExtractor={(item, i) => item._id ?? String(i)}
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      ListEmptyComponent={<EmptyState icon="chat-bubble-outline" title="No comments yet" message="Be the first to comment!" />}
      renderItem={({ item }) => (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Avatar uri={item.profilePicture} name={item.username || 'User'} size={38} />
          <Tap
            scaleTo={0.98}
            accessibilityRole="text"
            accessibilityHint={item.userId === me ? undefined : 'Hold to report'}
            onLongPress={item.userId === me ? undefined : () => onReport(item)}
            style={{ flexShrink: 1, backgroundColor: c.panel, borderRadius: radius.md, borderTopLeftRadius: 6, borderCurve: 'continuous', paddingHorizontal: 16, paddingVertical: 11, gap: 2 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>{item.username || 'User'}</Text>
              <Text variant="small" muted>{timeAgo(item.createdAt)}</Text>
            </View>
            <Text>{item.comment}</Text>
          </Tap>
        </View>
      )}
    />
  );
}

function Composer({ postId }: { postId: string }) {
  const { c } = useTheme();
  const queries = useQueryClient();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const canSend = !!text.trim() && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    const sent = text;
    try {
      const { comments } = await api.addComment(postId, sent.trim());
      queries.setQueryData(['comments', postId], comments);
      setText((now) => (now === sent ? '' : now)); // keep anything typed meanwhile
    } catch (e) {
      toast(`Couldn't add your comment. ${errorMessage(e)}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ backgroundColor: c.panel, borderRadius: radius.lg, borderCurve: 'continuous', padding: 6 }}>
      <Field
        placeholder="Add a comment…"
        value={text}
        onChangeText={setText}
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={send}
        maxLength={MAX_LENGTH}
        multiline
        style={{ minHeight: 0, maxHeight: 110 }}
        right={
          sending ? (
            <ActivityIndicator color={c.textMuted} style={{ width: 40, height: 40 }} />
          ) : (
            <CircleButton icon="arrow-upward" label="Send" size={40} active disabled={!canSend} onPress={send} style={{ marginRight: -10 }} />
          )
        }
      />
    </View>
  );
}
