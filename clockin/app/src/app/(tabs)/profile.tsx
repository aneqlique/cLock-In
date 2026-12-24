import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button, CircleButton, Icon } from '@/components/buttons';
import { EmptyState } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel } from '@/components/Screen';
import { Text } from '@/components/Text';
import { EditProfileSheet } from '@/features/social/EditProfileSheet';
import { PostList } from '@/features/social/PostList';
import { usePosts, useTasks } from '@/state/data';
import { useSession, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function ProfileScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const user = useUser();
  const { refreshUser } = useSession();
  const posts = usePosts(user._id);
  const tasks = useTasks();
  const [editing, setEditing] = useState(false);
  const name = `${user.firstName} ${user.lastName}`.trim();
  // A finished task is a journal entry.
  const entries = tasks.data?.filter((t) => t.status === 'completed').length;

  return (
    <>
      <PostList
        header={<HeaderPanel title="Profile" right={<CircleButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />} />}
        top={
          <Panel grain style={{ alignItems: 'center' }}>
            <Avatar uri={user.profilePicture} name={name || user.username} size={104} />
            <Text variant="h1" center style={{ marginTop: space.md }}>{name || 'Your name'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {user.isPrivate && (
                <View accessible accessibilityLabel="Private account">
                  <Icon name="lock-outline" size={15} color={c.textMuted} />
                </View>
              )}
              <Text muted>@{user.username}</Text>
            </View>
            {!!user.bio && <Text center style={{ marginTop: space.md }}>{user.bio}</Text>}
            <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.lg, alignSelf: 'stretch' }}>
              <Stat value={entries ?? '–'} label="Journal entries" />
              <Stat value={posts.data?.length ?? '–'} label="Posts" />
            </View>
            <Button label="Edit profile" icon="edit" onPress={() => setEditing(true)} style={{ marginTop: space.xs, alignSelf: 'stretch' }} />
          </Panel>
        }
        query={posts}
        onRefresh={() => Promise.all([refreshUser().catch(() => {}), posts.refetch(), tasks.refetch()])}
        errorTitle="Couldn't load your posts"
        empty={
          <EmptyState icon="auto-awesome" title="Nothing shared yet" message="Share an entry from your Journal and it will show up here." />
        }
      />
      <EditProfileSheet visible={editing} onClose={() => setEditing(false)} />
    </>
  );
}

function Stat({ value, label }: { value: ReactNode; label: string }) {
  const { c } = useTheme();
  return (
    <View accessible style={{ flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radius.md, backgroundColor: c.circle }}>
      <Text variant="title">{value}</Text>
      <Text variant="small" muted>{label}</Text>
    </View>
  );
}
