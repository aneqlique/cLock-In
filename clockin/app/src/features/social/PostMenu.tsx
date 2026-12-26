import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { confirm, toast } from '@/components/feedback';
import { Sheet, SheetOption } from '@/components/Sheet';
import type { Audience, Post } from '@/lib/types';
import { useRefreshTasks } from '@/state/data';
import { useUser } from '@/state/session';
import { useAudiences } from './audience';
import { ComposeSheet } from './ComposeSheet';
import { ExtrasSheet } from './extras';
import { PhotoOrderSheet } from './PhotoOrderSheet';
import { ReportSheet } from './ReportSheet';
import { authorIdOf, usePatchPost } from './posts';

/** What you can do with your own post, or report someone else's. Null `post` means closed. */
export function PostMenu({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const queries = useQueryClient();
  const patch = usePatchPost();
  const refresh = useRefreshTasks();
  const { _id: me } = useUser();
  const audiences = useAudiences();
  const [editing, setEditing] = useState<Post | null>(null);
  const [extrasFor, setExtrasFor] = useState<Post | null>(null);
  const [reporting, setReporting] = useState<Post | null>(null);
  const [arranging, setArranging] = useState<Post | null>(null);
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

  const removeTag = async (target: Post) => {
    try {
      await api.removeMyTag(target._id);
      patch(target._id, { people: target.people?.filter((p) => p._id !== me) });
      queries.invalidateQueries({ queryKey: ['notifications'] });
      toast("You're not tagged anymore");
    } catch (e) {
      toast(`Couldn't remove your tag. ${errorMessage(e)}`);
    }
  };

  const mine = !!last && authorIdOf(last) === me;
  const current = last?.audience ?? 'everyone';
  return (
    <>
      <Sheet visible={!!post} onClose={onClose} title={mine ? 'Your post' : 'Post'} size="fit">
        {last && !mine && (
          <>
            {last.people?.some((p) => p._id === me) && <SheetOption icon="person-remove" label="Remove my tag" hint="Your name won't show on this post" onPress={then(() => removeTag(last))} />}
            <SheetOption icon="outlined-flag" label="Report" hint="Tell us what's wrong with it" danger onPress={then(() => setReporting(last))} />
          </>
        )}
        {last && mine && (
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
            {!!last.tasks?.length && <SheetOption icon="edit" label="Edit post" hint="Caption, tasks, photo order, song, place and friends" onPress={then(() => setEditing(last))} />}
            {!last.tasks?.length && last.images.length > 1 && (
              <SheetOption icon="photo-library" label="Photo order" hint="Choose which photo comes first" onPress={then(() => setArranging(last))} />
            )}
            {!last.tasks?.length && (
              <SheetOption icon="music-note" label="Song, place and friends" hint={last.song || last.place || last.people?.length ? 'Change or remove them' : 'Add them to this post'} onPress={then(() => setExtrasFor(last))} />
            )}
            <SheetOption icon="delete-outline" label="Take down" hint="Your entries stay in the Journal" danger onPress={then(() => takeDown(last))} />
          </>
        )}
      </Sheet>
      <ComposeSheet key={editing?._id} visible={!!editing} post={editing ?? undefined} onClose={() => setEditing(null)} />
      <PhotoOrderSheet post={arranging} onClose={() => setArranging(null)} />
      <ReportSheet target={reporting && { kind: 'post', id: reporting._id }} onClose={() => setReporting(null)} />
      <ExtrasSheet post={extrasFor} onClose={() => setExtrasFor(null)} />
    </>
  );
}
