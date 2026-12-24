import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CircleButton, Segmented } from '@/components/buttons';
import { Creature } from '@/components/Creature';
import { EmptyState } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel } from '@/components/Screen';
import { useFollowRequests } from '@/features/social/people';
import { NewPostButton } from '@/features/social/NewPostButton';
import { PostList } from '@/features/social/PostList';
import type { FeedScope } from '@/lib/types';
import { useFeed } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const SCOPES: Record<FeedScope, { label: string; subtitle: string }> = {
  everyone: { label: 'Everyone', subtitle: 'What everyone has been clocking' },
  following: { label: 'Following', subtitle: 'From people you follow' },
  friends: { label: 'Friends', subtitle: 'From people who follow you back' },
};

export default function FeedScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const [scope, setScope] = useState<FeedScope>('everyone');
  const posts = useFeed(scope);
  const requests = useFollowRequests();
  const findPeople = () => router.push('/people');
  return (
    <PostList
      header={
        <HeaderPanel
          title="Feed"
          subtitle={SCOPES[scope].subtitle}
          left={<View style={{ width: 48, alignItems: 'center' }}><Creature width={36} /></View>}
          right={
            <CircleButton
              icon="person-search"
              label={requests.data?.length ? `Find people, ${requests.data.length} follow requests` : 'Find people'}
              dot={requests.data?.length ? c.danger : undefined}
              onPress={findPeople}
            />
          }
        />
      }
      top={
        <View style={{ gap: space.xs }}>
          <Panel padded={false} style={{ padding: space.sm }}>
            <Segmented
              value={scope}
              onChange={setScope}
              options={(Object.keys(SCOPES) as FeedScope[]).map((value) => ({ value, label: SCOPES[value].label }))}
            />
          </Panel>
          <NewPostButton />
        </View>
      }
      query={posts}
      onRefresh={() => Promise.all([posts.refetch(), requests.refetch()])}
      errorTitle="Couldn't load the feed"
      empty={
        scope === 'everyone' ? (
          <EmptyState icon="dynamic-feed" title="No public tasks yet" message="Complete tasks and share them from your Journal to see them here." />
        ) : (
          <EmptyState
            icon="people-outline"
            title={scope === 'friends' ? 'Nothing from friends yet' : 'Nothing here yet'}
            message={scope === 'friends' ? 'When you and someone follow each other, their posts show up here.' : 'Follow people to see their posts here.'}
            actionLabel="Find people"
            onAction={findPeople}
          />
        )
      }
    />
  );
}
