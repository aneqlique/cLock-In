import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { cardFromPost, type CardInfo } from '@/features/share/cards';
import { CardSheet } from '@/features/share/CardSheet';
import type { Post } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { space } from '@/theme/tokens';
import { FriendList } from './FriendList';
import { authorIdOf } from './posts';

/**
 * Sends a post to friends, or turns your own into a picture for other apps.
 * Other people's posts stay inside cLock-In. Null `post` means closed.
 */
export function ShareSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const { _id: me } = useUser();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const [sending, setSending] = useState<Post | null>(null);
  const [card, setCard] = useState<CardInfo | null>(null);
  const mine = !!post && authorIdOf(post) === me;

  // One sheet has to finish closing before iOS can show the next one.
  const then = (action: () => void) => () => {
    onClose();
    setTimeout(action, 400);
  };

  return (
    <>
      <Sheet visible={mine} onClose={onClose} title="Share" size="fit">
        <SheetOption icon="send" label="Send to a friend" hint="In a message" onPress={then(() => setSending(post))} />
        <SheetOption icon="auto-awesome" label="Make a picture" hint="For your story, other apps or your photos" onPress={then(() => post && setCard(cardFromPost(post, byKey, use24h)))} />
      </Sheet>
      <SendSheet post={sending ?? (mine ? null : post)} onClose={() => (sending ? setSending(null) : onClose())} />
      <CardSheet card={card} onClose={() => setCard(null)} />
    </>
  );
}

function SendSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  return post ? <Send key={post._id} post={post} onClose={onClose} /> : null;
}

function Send({ post, onClose }: { post: Post; onClose: () => void }) {
  const queries = useQueryClient();
  const { _id: me } = useUser();
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    const results = await Promise.allSettled(picked.map((id) => api.sendMessage(id, { text: text.trim(), postId: post._id })));
    queries.invalidateQueries({ queryKey: ['chats'] });
    queries.invalidateQueries({ queryKey: ['chat'] });
    const failed = picked.filter((_, i) => results[i].status === 'rejected');
    if (!failed.length) {
      toast(picked.length === 1 ? 'Sent' : `Sent to ${picked.length} friends`);
      return onClose();
    }
    // Only the ones that didn't go through stay picked
    setPicked(failed);
    setBusy(false);
    const { reason } = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    toast(`Couldn't send it. ${errorMessage(reason)}`);
  };

  return (
    <Sheet
      visible
      onClose={() => !busy && onClose()}
      title="Send to a friend"
      footer={
        picked.length > 0 && (
          <>
            <Field placeholder="Add a message…" value={text} onChangeText={setText} maxLength={1000} autoCapitalize="sentences" editable={!busy} />
            <Button label={picked.length === 1 ? 'Send' : `Send to ${picked.length}`} icon="send" loading={busy} onPress={send} style={{ marginTop: space.sm }} />
          </>
        )
      }
    >
      {post.audience === 'friends' && authorIdOf(post) !== me && (
        <Text variant="small" muted center style={{ padding: space.sm }}>Only @{post.username}&apos;s friends can open this post.</Text>
      )}
      <FriendList selected={picked} onPress={({ _id }) => !busy && setPicked((ids) => (ids.includes(_id) ? ids.filter((id) => id !== _id) : [...ids, _id]))} />
    </Sheet>
  );
}
