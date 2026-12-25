import type { UseQueryResult } from '@tanstack/react-query';
import { useCallback, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '@/api';
import { EmptyState, Skeleton } from '@/components/feedback';
import { ImageViewer } from '@/components/photos/ImageViewer';
import { BEHIND_HEADER, NAV_SPACE, OverList } from '@/components/Screen';
import { useTabReselect } from '@/lib/reselect';
import type { Post } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { CommentsSheet } from './CommentsSheet';
import { PostCard } from './PostCard';
import { PostMenu } from './PostMenu';
import { ShareSheet } from './ShareSheet';
import { useToggleLike } from './posts';
import { useAutoplay } from './useAutoplay';

type Props = {
  header: ReactNode;
  /** Scrolls with the posts */
  top?: ReactElement;
  query: UseQueryResult<Post[]>;
  onRefresh: () => Promise<unknown>;
  empty: ReactElement;
  errorTitle: string;
  /** False on pushed pages without the nav panel */
  tabs?: boolean;
  /** Shown in place of the posts, for a second tab on the same page */
  instead?: ReactElement;
};

/** A thin line from edge to edge between posts. */
function Divider() {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, marginHorizontal: -space.xs, backgroundColor: c.outline }} />;
}

/** A page of posts, with likes, comments and the photo viewer wired up. */
export function PostList({ header, top, query, onRefresh, empty, errorTitle, tabs = true, instead }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const like = useToggleLike();
  const [refreshing, setRefreshing] = useState(false);
  const [menuFor, setMenuFor] = useState<Post | null>(null);
  const [shareFor, setShareFor] = useState<Post | null>(null);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ images: string[]; index: number | null }>({ images: [], index: null });

  const autoplay = useAutoplay();

  const refresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };
  const list = useRef<FlatList<Post>>(null);
  useTabReselect(() => list.current?.scrollToOffset({ offset: 0 }), refreshing ? undefined : () => void refresh());
  const openComments = useCallback((post: Post) => setCommentsFor(post._id), []);
  const openPhoto = useCallback((images: string[], index: number) => setViewer({ images, index }), []);

  const placeholder = instead ?? (query.isPending ? (
    <View style={{ gap: space.xs }}>
      <Skeleton height={380} />
      <Skeleton height={200} />
    </View>
  ) : query.isError ? (
    <EmptyState icon="cloud-off" title={errorTitle} message={errorMessage(query.error)} actionLabel="Try again" onAction={() => void query.refetch()} />
  ) : (
    empty
  ));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <OverList>{header}</OverList>
      <FlatList
        ref={list}
        style={BEHIND_HEADER.style}
        data={instead ? [] : (query.data ?? [])}
        {...autoplay}
        keyExtractor={(p) => p._id}
        renderItem={({ item }) => <PostCard post={item} onLike={like} onComments={openComments} onPhoto={openPhoto} onMore={setMenuFor} onShare={setShareFor} />}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={top}
        ListEmptyComponent={placeholder}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textMuted} progressViewOffset={BEHIND_HEADER.top} />}
        contentContainerStyle={{ padding: space.xs, paddingTop: BEHIND_HEADER.top, gap: space.xs, paddingBottom: insets.bottom + (tabs ? NAV_SPACE : space.xl) }}
      />
      <CommentsSheet postId={commentsFor} onClose={() => setCommentsFor(null)} />
      <PostMenu post={menuFor} onClose={() => setMenuFor(null)} />
      <ShareSheet post={shareFor} onClose={() => setShareFor(null)} />
      <ImageViewer images={viewer.images} index={viewer.index} onClose={() => setViewer((v) => ({ ...v, index: null }))} />
    </View>
  );
}
