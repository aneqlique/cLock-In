import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { api, errorMessage } from '@/api';
import { toast } from '@/components/feedback';
import type { Post } from '@/lib/types';
import { useUser } from '@/state/session';

export const authorIdOf = (post: Post) => (typeof post.userId === 'string' ? post.userId : (post.userId?._id ?? ''));

/** Updates a post in the feed and on profiles at once. */
export function usePatchPost() {
  const queries = useQueryClient();
  return useCallback(
    (id: string, patch: Partial<Post>) =>
      queries.setQueriesData<Post[]>({ queryKey: ['posts'] }, (list) =>
        list?.map((p) => (p._id === id ? { ...p, ...patch } : p))
      ),
    [queries]
  );
}

/** Like or unlike right away, then settle on the server's answer or undo. */
export function useToggleLike() {
  const patch = usePatchPost();
  const queries = useQueryClient();
  const { _id: me } = useUser();
  const busy = useRef(new Set<string>());

  return useCallback(
    async (post: Post) => {
      if (busy.current.has(post._id)) return;
      busy.current.add(post._id);
      const likedBy = post.likedBy ?? [];
      const liked = likedBy.includes(me);
      // A refetch already on its way would briefly undo the change.
      await queries.cancelQueries({ queryKey: ['posts'] });
      patch(post._id, {
        likes: Math.max(0, post.likes + (liked ? -1 : 1)),
        likedBy: liked ? likedBy.filter((id) => id !== me) : [...likedBy, me],
      });
      try {
        const { likes, likedBy: saved } = await api.toggleLike(post._id);
        patch(post._id, { likes, likedBy: saved });
      } catch (e) {
        patch(post._id, { likes: post.likes, likedBy });
        toast(`Couldn't update your like. ${errorMessage(e)}`);
      } finally {
        busy.current.delete(post._id);
      }
    },
    [me, patch, queries]
  );
}
