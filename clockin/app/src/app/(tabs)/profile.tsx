import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CircleButton, Segmented } from '@/components/buttons';
import { EmptyState } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel } from '@/components/Screen';
import { EditProfileSheet } from '@/features/social/EditProfileSheet';
import { useFollowRequests, usePerson, type Connection } from '@/features/social/people';
import { NewPostButton } from '@/features/social/NewPostButton';
import { PostList } from '@/features/social/PostList';
import { ProfileCard } from '@/features/social/ProfileCard';
import { lookOf, statusAt } from '@/lib/character';
import { useCategories, useClockTasks, useNow, usePosts, useTagged, useTasks } from '@/state/data';
import { useSession, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function ProfileScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const user = useUser();
  const { refreshUser } = useSession();
  const posts = usePosts(user._id);
  const tagged = useTagged();
  const tasks = useTasks();
  const { clockTasks } = useClockTasks();
  const { byKey } = useCategories();
  const now = useNow();
  const look = lookOf(statusAt(clockTasks, now, byKey, user.character));
  const requests = useFollowRequests();
  const me = usePerson(user._id);
  const counts = me.data?.counts;
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<'posts' | 'tagged'>('posts');
  // The tab is only there while someone has you tagged
  const hasTags = !!tagged.data?.length;
  const onTagged = hasTags && tab === 'tagged';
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
            {hasTags && (
              <Panel padded={false} style={{ padding: space.sm }}>
                <Segmented
                  value={onTagged ? 'tagged' : 'posts'}
                  onChange={setTab}
                  options={[{ value: 'posts', label: 'Posts', icon: 'grid-view' }, { value: 'tagged', label: 'Tagged', icon: 'person-pin' }]}
                />
              </Panel>
            )}
            {!onTagged && <NewPostButton />}
          </View>
        }
        query={onTagged ? tagged : posts}
        onRefresh={() => Promise.all([refreshUser().catch(() => {}), posts.refetch(), tagged.refetch(), tasks.refetch(), me.refetch(), requests.refetch()])}
        errorTitle="Couldn't load your posts"
        empty={
          <EmptyState icon="auto-awesome" title="Nothing shared yet" message="Share an entry from your Journal and it will show up here." />
        }
      />
      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
    </>
  );
}
