import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { CircleButton, Segmented } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel } from '@/components/Screen';
import { EntryGrid } from '@/features/journal/EntryGrid';
import { JournalEntrySheet } from '@/features/journal/JournalEntrySheet';
import { useInGroupPost } from '@/features/social/audience';
import { EditProfileSheet } from '@/features/social/EditProfileSheet';
import { useFollowRequests, usePerson, type Connection } from '@/features/social/people';
import { NewPostButton } from '@/features/social/NewPostButton';
import { PostList } from '@/features/social/PostList';
import { ProfileCard } from '@/features/social/ProfileCard';
import { lookOf, statusAt } from '@/lib/character';
import { entryDate } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useCategories, useClockTasks, useNow, usePosts, useTasks } from '@/state/data';
import { useSession, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function ProfileScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const user = useUser();
  const { refreshUser } = useSession();
  const posts = usePosts(user._id);
  const tasks = useTasks();
  const { clockTasks } = useClockTasks();
  const { byKey } = useCategories();
  const now = useNow();
  const look = lookOf(statusAt(clockTasks, now, byKey, user.character));
  const requests = useFollowRequests();
  const me = usePerson(user._id);
  const counts = me.data?.counts;
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'shared' | 'mine'>('shared');
  const [entry, setEntry] = useState<Task | null>(null);
  const inGroupPost = useInGroupPost();
  // Finished tasks nobody else can see, newest first
  const mine = useMemo(
    () =>
      tasks.data
        ?.filter((t) => t.status === 'completed' && !t.setPublic && !inGroupPost(t._id))
        .sort((a, b) => (entryDate(b)?.getTime() ?? 0) - (entryDate(a)?.getTime() ?? 0)),
    [tasks.data, inGroupPost]
  );
  const open = (tab: Connection) => () => router.push({ pathname: '/people', params: { tab } });

  return (
    <>
      <PostList
        header={
          <HeaderPanel
            title="Profile"
            left={
              <CircleButton
                icon="people-outline"
                label={requests.data?.length ? `People, ${requests.data.length} follow requests` : 'People'}
                dot={requests.data?.length ? c.danger : undefined}
                onPress={() => router.push('/people')}
              />
            }
            right={<CircleButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />}
          />
        }
        top={
          <View style={{ gap: space.xs }}>
            <ProfileCard
              corner={<CircleButton size={40} icon="edit" label="Edit profile" onPress={() => setEditing(true)} />}
              person={{ ...user, isPrivate: !!user.isPrivate }}
              look={look}
              stats={[
                [
                  // A finished task is a journal entry.
                  { label: 'Journal entries', value: tasks.data?.filter((t) => t.status === 'completed').length },
                  { label: 'Posts', value: posts.data?.length },
                ],
                [
                  { label: 'Friends', value: counts?.friends, onPress: open('friends') },
                  { label: 'Followers', value: counts?.followers, onPress: open('followers') },
                  { label: 'Following', value: counts?.following, onPress: open('following') },
                ],
              ]}
            />
            <Panel padded={false} style={{ padding: space.sm }}>
              <Segmented
                value={tab}
                onChange={setTab}
                options={[{ value: 'shared', label: 'Shared', icon: 'people-outline' }, { value: 'mine', label: 'Only mine', icon: 'lock-outline' }]}
              />
            </Panel>
            {tab === 'shared' && <NewPostButton />}
          </View>
        }
        instead={
          tab === 'shared' ? undefined : !mine || !posts.data ? (
            // Until posts load we can't tell which entries are shared
            posts.isError || tasks.isError ? <EmptyState icon="cloud-off" title="Couldn't load your entries" message="Pull down to try again." /> : <Skeleton height={230} />
          ) : mine.length ? (
            <EntryGrid tasks={mine} onOpen={setEntry} />
          ) : (
            <EmptyState icon="lock-outline" title="Nothing kept to yourself" message="Finished tasks you don't share show up here, for your eyes only." />
          )
        }
        query={posts}
        onRefresh={() => Promise.all([refreshUser().catch(() => {}), posts.refetch(), tasks.refetch(), me.refetch(), requests.refetch()])}
        errorTitle="Couldn't load your posts"
        empty={
          <EmptyState icon="auto-awesome" title="Nothing shared yet" message="Share an entry from your Journal and it will show up here." />
        }
      />
      <JournalEntrySheet task={entry} onClose={() => setEntry(null)} />
      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
    </>
  );
}
