import { useQueryClient } from '@tanstack/react-query';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { api, errorMessage } from '@/api';
import { CircleButton, Segmented } from '@/components/buttons';
import { EmptyState, Skeleton, toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useFinishTask } from '@/features/clock/useFinishTask';
import { MomentsViewer } from '@/features/moments/MomentsViewer';
import { useMoments } from '@/features/moments/moments';
import { NotificationRow } from '@/features/notifications/NotificationRow';
import { useNotifications } from '@/features/notifications/notifications';
import { TaskAlertRow } from '@/features/notifications/TaskAlertRow';
import { useTaskAlerts } from '@/features/notifications/taskAlerts';
import { CommentsSheet } from '@/features/social/CommentsSheet';
import { useFollowRequests } from '@/features/social/people';
import { RequestRow } from '@/features/social/PersonRow';
import type { TaskAlert } from '@/lib/reminders';
import type { Notification } from '@/lib/types';
import { useRefreshTasks } from '@/state/data';
import { space } from '@/theme/tokens';

type Filter = 'all' | 'tasks' | 'people';

/** Your tasks that need a look, and what people did: follow requests, follows, likes, comments and friends' moments. */
export default function NotificationsScreen() {
  const router = useRouter();
  const queries = useQueryClient();
  const notifications = useNotifications();
  const requests = useFollowRequests();
  const moments = useMoments();
  const { alerts, unseen, markSeen, now } = useTaskAlerts();
  const refreshTasks = useRefreshTasks();
  const finishTask = useFinishTask();
  const focused = useIsFocused();
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [watching, setWatching] = useState<{ personId: string; momentId?: string } | null>(null);
  // Stay marked as new until you leave the page, though they count as read right away
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const { data } = notifications;

  useEffect(() => {
    if (!focused) return;
    return () => setFresh(new Set());
  }, [focused]);

  useEffect(() => {
    if (!focused || !unseen.length) return;
    setFresh((before) => new Set([...before, ...unseen.map((a) => a.id)]));
    markSeen();
  }, [focused, unseen, markSeen]);

  useEffect(() => {
    if (!focused) return;
    const unread = data?.filter((n) => !n.read).map((n) => n._id);
    if (!unread?.length) return;
    api.readNotifications().then(
      () => {
        setFresh((before) => new Set([...before, ...unread]));
        queries.setQueryData<Notification[]>(['notifications'], (list) => list?.map((n) => (unread.includes(n._id) ? { ...n, read: true } : n)));
      },
      () => {} // they stay unread, and the next visit tries again
    );
  }, [focused, data, queries]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([notifications.refetch(), requests.refetch(), moments.refetch(), refreshTasks()]).catch(() => {});
    setRefreshing(false);
  };

  const open = (n: Notification) => {
    if (n.kind === 'comment' && n.postId) return setCommentsFor(n.postId);
    if ((n.kind === 'like' || n.kind === 'tag') && n.postId) return router.push({ pathname: '/post/[id]', params: { id: n.postId } });
    if (n.kind === 'moment' && moments.data?.some((p) => p.moments.some((m) => m._id === n.momentId))) {
      return setWatching({ personId: n.from._id, momentId: n.momentId });
    }
    router.push({ pathname: '/user/[id]', params: { id: n.from._id } });
  };

  const finish = async (task: TaskAlert['task'], endedAt?: Date) => {
    // It belongs to the day it was planned for, even when you answer the next morning
    if (await finishTask(task, endedAt)) toast(`Nice! "${task.title}" is done.`);
  };

  const people = filter !== 'tasks';
  const waiting = people ? (requests.data ?? []) : [];
  const toDo = filter !== 'people' ? alerts : [];
  const isNew = (n: Notification) => !n.read || fresh.has(n._id);
  const row = (n: Notification) => <NotificationRow key={n._id} item={n} isNew={isNew(n)} onPress={() => open(n)} />;
  const newer = people ? (data?.filter(isNew) ?? []) : [];
  const older = people ? (data?.filter((n) => !isNew(n)) ?? []) : [];
  const empty = !toDo.length && !waiting.length && !newer.length && !older.length;

  return (
    <>
      <Screen
        onRefresh={refresh}
        refreshing={refreshing}
        tabs={false}
        header={<HeaderPanel title="Notifications" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
      >
        <Panel padded={false} style={{ padding: space.sm }}>
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            options={[{ value: 'all', label: 'All' }, { value: 'tasks', label: 'Tasks' }, { value: 'people', label: 'People' }]}
          />
        </Panel>
        {/* Tasks and requests wait for you, so they come before the news */}
        {toDo.length > 0 && (
          <>
            <Heading>Your tasks</Heading>
            {toDo.map((a) => (
              <TaskAlertRow
                key={a.id}
                alert={a}
                now={now}
                isNew={fresh.has(a.id)}
                onPress={() => router.navigate('/')}
                onDone={() => void finish(a.task, a.kind === 'ended' ? a.task.end : undefined)}
              />
            ))}
          </>
        )}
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
        {people && notifications.isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={76} />)
        ) : people && notifications.isError && !data ? (
          <EmptyState icon="cloud-off" title="Couldn't load your notifications" message={errorMessage(notifications.error)} actionLabel="Try again" onAction={() => void notifications.refetch()} />
        ) : (
          empty && (
            filter === 'tasks' ? (
              <EmptyState icon="task-alt" title="You're all caught up" message="Tasks that are ending soon, or that you haven't marked done, show up here." />
            ) : (
              <EmptyState
                icon="notifications-none"
                title="Nothing new yet"
                message={`${filter === 'all' ? 'Task reminders, follows' : 'Follows'}, likes, comments and your friends' moments show up here.`}
              />
            )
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
