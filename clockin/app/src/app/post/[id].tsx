import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleButton } from '@/components/buttons';
import { EmptyState } from '@/components/feedback';
import { HeaderPanel } from '@/components/Screen';
import { PostList } from '@/features/social/PostList';
import { authorIdOf } from '@/features/social/posts';
import { usePost } from '@/state/data';
import { useUser } from '@/state/session';

/** One post, opened from a notification or a message. */
export default function PostScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { _id: me } = useUser();
  const query = usePost(id);
  const mine = !!query.data?.[0] && authorIdOf(query.data[0]) === me;
  return (
    <PostList
      tabs={false}
      header={<HeaderPanel title={mine ? 'Your post' : 'Post'} left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
      query={query}
      onRefresh={query.refetch}
      errorTitle="Couldn't load this post"
      empty={<EmptyState icon="auto-awesome" title="This post is gone" />}
    />
  );
}
