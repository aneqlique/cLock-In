import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { useFollowRequests } from '@/features/social/people';
import { useSession } from '@/state/session';

/** Newest first. */
export function useNotifications() {
  const { user } = useSession();
  return useQuery({ queryKey: ['notifications'], queryFn: api.notifications, enabled: !!user, refetchInterval: 60_000 });
}

/** Unread notifications plus follow requests waiting for an answer. */
export function useUnreadCount(): number {
  const { data } = useNotifications();
  const { data: requests } = useFollowRequests();
  return (data?.filter((n) => !n.read).length ?? 0) + (requests?.length ?? 0);
}
