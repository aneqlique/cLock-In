import { useCallback, useMemo } from 'react';
import { Segmented } from '@/components/buttons';
import { Sheet, SheetOption } from '@/components/Sheet';
import type { IconName } from '@/lib/categories';
import type { Audience, Task, TaskUpdate } from '@/lib/types';
import { usePosts } from '@/state/data';
import { useUser } from '@/state/session';

/** Who sees an entry. "me" keeps it off the feed. */
export type Sharing = Audience | 'me';

/** Names and icons for each choice. On a private account, "everyone" is the followers you approved. */
export function useAudiences(): Record<Sharing, { label: string; hint: string; icon: IconName }> {
  const { isPrivate } = useUser();
  return useMemo(
    () => ({
      everyone: isPrivate
        ? { label: 'Followers', hint: 'Followers you approved', icon: 'people-outline' }
        : { label: 'Everyone', hint: 'Anyone on cLock-In', icon: 'public' },
      friends: { label: 'Friends', hint: 'People who follow you back', icon: 'favorite-border' },
      me: { label: 'Only me', hint: 'Stays in your Journal', icon: 'lock-outline' },
    }),
    [isPrivate]
  );
}

export const sharingOf = (task: Task): Sharing => (task.setPublic ? (task.audience ?? 'everyone') : 'me');

export const sharingUpdate = (value: Sharing): TaskUpdate =>
  value === 'me' ? { setPublic: false } : { setPublic: true, audience: value };

/** Tells whether a task is in one of your posts of several tasks. */
export function useInGroupPost() {
  const { _id: me } = useUser();
  const { data } = usePosts(me);
  const ids = useMemo(() => new Set(data?.flatMap((p) => p.tasks?.map((t) => t.taskId) ?? [])), [data]);
  return useCallback((taskId: string) => ids.has(taskId), [ids]);
}

export function AudiencePicker<T extends Sharing>({ value, choices, onChange }: { value: T; choices: readonly T[]; onChange: (value: T) => void }) {
  const audiences = useAudiences();
  return <Segmented value={value} onChange={onChange} options={choices.map((v) => ({ value: v, label: audiences[v].label }))} />;
}

export function AudienceSheet({ visible, value, onPick, onClose }: {
  visible: boolean; value: Sharing; onPick: (value: Sharing) => void; onClose: () => void;
}) {
  const audiences = useAudiences();
  return (
    <Sheet visible={visible} onClose={onClose} title="Who can see it?" size="fit">
      {(['everyone', 'friends', 'me'] as const).map((v) => (
        <SheetOption
          key={v}
          icon={v === value ? 'check-circle' : audiences[v].icon}
          label={audiences[v].label}
          hint={audiences[v].hint}
          onPress={() => {
            onClose();
            if (v !== value) onPick(v);
          }}
        />
      ))}
    </Sheet>
  );
}
