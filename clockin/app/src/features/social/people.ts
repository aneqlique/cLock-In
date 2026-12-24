import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { api, errorMessage } from '@/api';
import { confirm, toast } from '@/components/feedback';
import type { Person, PersonDetails, Relation } from '@/lib/types';
import { useSession } from '@/state/session';

export type Connection = 'friends' | 'following' | 'followers';

export const useFollowRequests = () => {
  const { user } = useSession();
  return useQuery({ queryKey: ['people', 'requests'], queryFn: api.followRequests, enabled: !!user });
};
export const usePerson = (id: string) => useQuery({ queryKey: ['people', 'one', id], queryFn: () => api.person(id) });
export const useConnections = (id: string, kind: Connection) =>
  useQuery({ queryKey: ['people', 'list', id, kind], queryFn: () => api.connections(id, kind) });
export const usePeopleSearch = (q: string) =>
  useQuery({ queryKey: ['people', 'search', q], queryFn: () => api.searchPeople(q), enabled: q.length >= 2 });
export const useBlocked = () => useQuery({ queryKey: ['people', 'blocked'], queryFn: api.blockedPeople });

/** Follow, block and so on: one action at a time per person, with messages when something fails. */
export function useRelationActions(person: Pick<Person, '_id' | 'username' | 'isPrivate' | 'relation'>) {
  const queries = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { _id: id, username, relation } = person;

  const run = useCallback(
    async (action: () => Promise<{ relation: Relation }>) => {
      setBusy(true);
      try {
        const { relation: next } = await action();
        // Show it right away, then load the real lists and numbers
        const patch = <T extends Person>(p: T): T => (p._id === id ? { ...p, relation: next } : p);
        for (const key of ['search', 'list']) {
          queries.setQueriesData<Person[]>({ queryKey: ['people', key] }, (list) => list?.map(patch));
        }
        queries.setQueryData<PersonDetails>(['people', 'one', id], (p) => p && patch(p));
        queries.invalidateQueries({ queryKey: ['people'] });
        queries.invalidateQueries({ queryKey: ['posts'] });
        return true;
      } catch (e) {
        toast(errorMessage(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [id, queries]
  );

  const toggleFollow = async () => {
    if (relation.following === 'none') return run(() => api.follow(id));
    if (relation.following === 'accepted') {
      const ok = await confirm({
        title: `Unfollow @${username}?`,
        message: person.isPrivate
          ? "This account is private, so you'd have to ask to follow again."
          : relation.friends
            ? "You won't be friends anymore."
            : undefined,
        confirmLabel: 'Unfollow',
        destructive: true,
      });
      if (!ok) return false;
    }
    return run(() => api.unfollow(id));
  };

  const block = async () => {
    const ok = await confirm({
      title: `Block @${username}?`,
      message: "You won't see each other's posts, comments or profiles, and you'll stop following each other. They aren't told.",
      confirmLabel: 'Block',
      destructive: true,
    });
    return ok && run(() => api.block(id));
  };

  const removeFollower = async () => {
    const ok = await confirm({
      title: `Remove @${username}?`,
      message: "They'll stop following you. They aren't told.",
      confirmLabel: 'Remove',
      destructive: true,
    });
    return ok && run(() => api.removeFollower(id));
  };

  return {
    busy,
    toggleFollow,
    block,
    removeFollower,
    unblock: () => run(() => api.unblock(id)),
    accept: () => run(() => api.acceptRequest(id)),
    decline: () => run(() => api.removeFollower(id)),
  };
}
