import { View } from 'react-native';
import { Creature } from '@/components/Creature';
import { EmptyState } from '@/components/feedback';
import { HeaderPanel } from '@/components/Screen';
import { PostList } from '@/features/social/PostList';
import { usePosts } from '@/state/data';

export default function FeedScreen() {
  const posts = usePosts();
  return (
    <PostList
      header={
        <HeaderPanel
          title="Feed"
          subtitle="What everyone has been clocking"
          right={<View style={{ width: 48, alignItems: 'center' }}><Creature width={36} /></View>}
        />
      }
      query={posts}
      onRefresh={posts.refetch}
      errorTitle="Couldn't load the feed"
      empty={
        <EmptyState
          icon="dynamic-feed"
          title="No public tasks yet"
          message="Complete tasks and share them from your Journal to see them here."
        />
      }
    />
  );
}
