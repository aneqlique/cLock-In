import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { confirm, toast } from '@/components/feedback';
import { Sheet, SheetOption } from '@/components/Sheet';
import type { Audience, Post } from '@/lib/types';
import { useRefreshTasks } from '@/state/data';
import { useAudiences } from './audience';
import { ComposeSheet } from './ComposeSheet';
import { ExtrasSheet } from './extras';
import { usePatchPost } from './posts';

/** What you can do with your own post. Null `post` means closed. */
export function PostMenu({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const queries = useQueryClient();
  const patch = usePatchPost();
  const refresh = useRefreshTasks();
  const audiences = useAudiences();
  const [editing, setEditing] = useState<Post | null>(null);
  const [extrasFor, setExtrasFor] = useState<Post | null>(null);
  // Keeps the content while the sheet slides away
  const [last, setLast] = useState(post);
  if (post && post !== last) setLast(post);

  // One sheet has to finish closing before iOS can show the next thing.
  const then = (action: () => unknown) => () => {
    onClose();
    setTimeout(action, 400);
  };

  const changeAudience = async (target: Post, audience: Audience) => {
    patch(target._id, { audience });
    try {
      await api.updatePost(target._id, { audience });
      toast(audience === 'friends' ? 'Only friends can see it now' : `${audiences.everyone.label} can see it now`);
    } catch (e) {
      patch(target._id, { audience: target.audience });
      toast(`Couldn't change who sees it. ${errorMessage(e)}`);
    }
    refresh().catch(() => {});
  };

  const takeDown = async (target: Post) => {
    const ok = await confirm({
      title: 'Take this post down?',
      message: 'Its likes and comments go too. Your entries stay in the Journal.',
      confirmLabel: 'Take down',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.deletePost(target._id);
      queries.invalidateQueries({ queryKey: ['people', 'one'] });
      refresh().catch(() => {});
      toast('Post taken down');
    } catch (e) {
      toast(`Couldn't take it down. ${errorMessage(e)}`);
    }
  };

  const current = last?.audience ?? 'everyone';
  return (
    <>
      <Sheet visible={!!post} onClose={onClose} title="Your post" size="fit">
        {last && (
          <>
            {(['everyone', 'friends'] as const).map((v) => (
              <SheetOption
                key={v}
                icon={v === current ? 'check-circle' : audiences[v].icon}
                label={audiences[v].label}
                hint={v === current ? 'Can see this post' : `Let ${v === 'friends' ? 'only friends' : audiences[v].label.toLowerCase()} see it`}
                onPress={() => {
                  onClose();
                  if (v !== current) void changeAudience(last, v);
                }}
              />
            ))}
            {!!last.tasks?.length && <SheetOption icon="edit" label="Edit post" hint="Caption, tasks, song and place" onPress={then(() => setEditing(last))} />}
            {!last.tasks?.length && (
              <SheetOption icon="music-note" label="Song and place" hint={last.song || last.place ? 'Change or remove them' : 'Add them to this post'} onPress={then(() => setExtrasFor(last))} />
            )}
            <SheetOption icon="delete-outline" label="Take down" hint="Your entries stay in the Journal" danger onPress={then(() => takeDown(last))} />
          </>
        )}
      </Sheet>
      <ComposeSheet key={editing?._id} visible={!!editing} post={editing ?? undefined} onClose={() => setEditing(null)} />
      <ExtrasSheet post={extrasFor} onClose={() => setExtrasFor(null)} />
    </>
  );
}
