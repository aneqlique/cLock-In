import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { api, errorMessage } from '@/api';
import { CircleButton } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { MomentsViewer } from '@/features/moments/MomentsViewer';
import { useMoments } from '@/features/moments/moments';
import { NotificationRow } from '@/features/notifications/NotificationRow';
import { useNotifications } from '@/features/notifications/notifications';
import { CommentsSheet } from '@/features/social/CommentsSheet';
import { useFollowRequests } from '@/features/social/people';
import { RequestRow } from '@/features/social/PersonRow';
import type { Notification } from '@/lib/types';
import { space } from '@/theme/tokens';

/** Follow requests, follows, likes, comments and friends' moments. */
export default function NotificationsScreen() {
  const router = useRouter();
  const queries = useQueryClient();
  const notifications = useNotifications();
  const requests = useFollowRequests();
  const moments = useMoments();
  const [refreshing, setRefreshing] = useState(false);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [watching, setWatching] = useState<{ personId: string; momentId?: string } | null>(null);
  // Stay marked as new until the page closes, though they count as read right away
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const { data } = notifications;

  useEffect(() => {
    const unread = data?.filter((n) => !n.read).map((n) => n._id);
    if (!unread?.length) return;
    api.readNotifications().then(
      () => {
        setFresh((before) => new Set([...before, ...unread]));
        queries.setQueryData<Notification[]>(['notifications'], (list) => list?.map((n) => (unread.includes(n._id) ? { ...n, read: true } : n)));
      },
      () => {} // they stay unread, and the next visit tries again
    );
  }, [data, queries]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([notifications.refetch(), requests.refetch(), moments.refetch()]);
    setRefreshing(false);
  };

  const open = (n: Notification) => {
    if (n.kind === 'comment' && n.postId) return setCommentsFor(n.postId);
    if (n.kind === 'like' && n.postId) return router.push({ pathname: '/post/[id]', params: { id: n.postId } });
    if (n.kind === 'moment' && moments.data?.some((p) => p.moments.some((m) => m._id === n.momentId))) {
      return setWatching({ personId: n.from._id, momentId: n.momentId });
    }
    router.push({ pathname: '/user/[id]', params: { id: n.from._id } });
  };

  const waiting = requests.data ?? [];
  const isNew = (n: Notification) => !n.read || fresh.has(n._id);
  const row = (n: Notification) => <NotificationRow key={n._id} item={n} isNew={isNew(n)} onPress={() => open(n)} />;
  const newer = data?.filter(isNew) ?? [];
  const older = data?.filter((n) => !isNew(n)) ?? [];

  return (
    <>
      <Screen
        tabs={false}
        onRefresh={refresh}
        refreshing={refreshing}
        header={<HeaderPanel title="Notifications" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
      >
        {waiting.length > 0 && (
          <>
            <Heading>{waiting.length === 1 ? '1 follow request' : `${waiting.length} follow requests`}</Heading>
            {waiting.map((p) => <RequestRow key={p._id} person={p} />)}
          </>
        )}
        {newer.length > 0 && (
          <>
            <Heading>New</Heading>
            {newer.map(row)}
          </>
        )}
        {older.length > 0 && (
          <>
            <Heading>Earlier</Heading>
            {older.map(row)}
          </>
        )}
        {notifications.isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={76} />)
        ) : notifications.isError && !data ? (
          <EmptyState icon="cloud-off" title="Couldn't load your notifications" message={errorMessage(notifications.error)} actionLabel="Try again" onAction={() => void notifications.refetch()} />
        ) : (
          !data?.length && !waiting.length && (
            <EmptyState icon="notifications-none" title="Nothing new yet" message="Follows, likes, comments and your friends' moments show up here." />
          )
        )}
      </Screen>
      <CommentsSheet postId={commentsFor} onClose={() => setCommentsFor(null)} />
      {watching && moments.data && <MomentsViewer people={moments.data} {...watching} onClose={() => setWatching(null)} />}
    </>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 4 }}>{children}</Text>
);
