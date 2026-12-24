import type { UseQueryResult } from '@tanstack/react-query';
import { useCallback, useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '@/api';
import { EmptyState, Skeleton } from '@/components/feedback';
import { ImageViewer } from '@/components/photos/ImageViewer';
import { NAV_SPACE } from '@/components/Screen';
import type { Post } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { CommentsSheet } from './CommentsSheet';
import { PostCard } from './PostCard';
import { useToggleLike } from './posts';

type Props = {
  header: ReactNode;
  /** Scrolls with the posts */
  top?: ReactElement;
  query: UseQueryResult<Post[]>;
  onRefresh: () => Promise<unknown>;
  empty: ReactElement;
  errorTitle: string;
};

/** A tab page of posts, with likes, comments and the photo viewer wired up. */
export function PostList({ header, top, query, onRefresh, empty, errorTitle }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const like = useToggleLike();
  const [refreshing, setRefreshing] = useState(false);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ images: string[]; index: number | null }>({ images: [], index: null });

  const refresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };
  const openComments = useCallback((post: Post) => setCommentsFor(post._id), []);
  const openPhoto = useCallback((images: string[], index: number) => setViewer({ images, index }), []);

  const placeholder = query.isPending ? (
    <View style={{ gap: space.xs }}>
      <Skeleton height={380} />
      <Skeleton height={200} />
    </View>
  ) : query.isError ? (
    <EmptyState icon="cloud-off" title={errorTitle} message={errorMessage(query.error)} actionLabel="Try again" onAction={() => void query.refetch()} />
  ) : (
    empty
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {header}
      <FlatList
        data={query.data ?? []}
        keyExtractor={(p) => p._id}
        renderItem={({ item }) => <PostCard post={item} onLike={like} onComments={openComments} onPhoto={openPhoto} />}
        ListHeaderComponent={top}
        ListEmptyComponent={placeholder}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textMuted} />}
        contentContainerStyle={{ padding: space.xs, gap: space.xs, paddingBottom: insets.bottom + NAV_SPACE }}
      />
      <CommentsSheet postId={commentsFor} onClose={() => setCommentsFor(null)} />
      <ImageViewer images={viewer.images} index={viewer.index} onClose={() => setViewer((v) => ({ ...v, index: null }))} />
    </View>
  );
}
