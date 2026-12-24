import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleButton } from '@/components/buttons';
import { EmptyState } from '@/components/feedback';
import { HeaderPanel } from '@/components/Screen';
import { PostList } from '@/features/social/PostList';
import { usePosts } from '@/state/data';
import { useUser } from '@/state/session';

/** One of your own posts, opened from a notification. */
export default function PostScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const posts = usePosts(useUser()._id);
  const query = { ...posts, data: posts.data?.filter((p) => p._id === id) } as typeof posts;
  return (
    <PostList
      tabs={false}
      header={<HeaderPanel title="Your post" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
      query={query}
      onRefresh={posts.refetch}
      errorTitle="Couldn't load this post"
      empty={<EmptyState icon="auto-awesome" title="This post is gone" />}
    />
  );
}
