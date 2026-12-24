import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { memo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Avatar } from '@/components/Avatar';
import { CircleButton, Icon } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { Panel } from '@/components/Panel';
import { PhotoCarousel } from '@/components/photos/PhotoCarousel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon, postCategory, type IconName } from '@/lib/categories';
import { formatRange, timeAgo } from '@/lib/dates';
import type { Post, PostTask } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { authorIdOf } from './posts';
import { PostSong } from './SongPill';

const NOTE_LINES = 3;
const PHOTO_INSET = space.sm;

type Props = {
  post: Post;
  onLike: (post: Post) => void;
  onComments: (post: Post) => void;
  onPhoto: (images: string[], index: number) => void;
  /** Opens the menu on your own posts */
  onMore: (post: Post) => void;
};

/** One shared journal entry, or several in one post, on the Feed and on profiles. */
export const PostCard = memo(function PostCard({ post, onLike, onComments, onPhoto, onMore }: Props) {
  const { c } = useTheme();
  const { _id: me } = useUser();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const author = typeof post.userId === 'object' ? post.userId : null;
  const username = post.username || author?.username || 'User';
  const liked = post.likedBy?.includes(me) ?? false;
  const images = post.images ?? [];
  // Your own posts follow your live categories; others carry a snapshot.
  const category = authorIdOf(post) === me ? byKey(post.category) : postCategory(post);
  const tasks = post.tasks ?? [];
  const grouped = tasks.length > 0;
  const forFriends = post.audience === 'friends';
  const [photo, setPhoto] = useState(0);
  const burst = useSharedValue(0);
  const burstOpacity = useSharedValue(0);
  const burstStyle = useAnimatedStyle(() => ({ opacity: burstOpacity.value, transform: [{ scale: burst.value }] }));

  const doubleTapLike = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    burst.value = 0.3;
    burst.value = withSpring(1, { damping: 9, stiffness: 220 });
    burstOpacity.value = withSequence(
      withTiming(1, { duration: 60 }),
      withDelay(480, withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) }))
    );
    if (!liked) onLike(post);
  };

  const authorId = authorIdOf(post);
  const openAuthor = () =>
    authorId === me ? router.navigate('/profile') : router.navigate({ pathname: '/user/[id]', params: { id: authorId } });

  const photoWidth = width - space.xs * 2 - PHOTO_INSET * 2;
  const photoHeight = Math.round(photoWidth * 0.92);
  return (
    <Panel padded={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, paddingBottom: space.md }}>
        <Tap
          scaleTo={0.98}
          disabled={!authorId}
          accessibilityLabel={`${username}, ${timeAgo(post.createdAt)}${forFriends ? ', friends only' : ''}${post.place ? `, at ${post.place}` : ''}`}
          accessibilityHint="Opens the profile"
          onPress={openAuthor}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}
        >
          <Avatar uri={post.profilePicture || author?.profilePicture} name={username} size={46} />
          <View style={{ flex: 1 }}>
            <Text variant="subtitle" numberOfLines={1}>{username}</Text>
            <Text variant="small" muted numberOfLines={1}>
              {[timeAgo(post.createdAt), grouped ? `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}` : formatRange(post.timeRange, use24h)].filter(Boolean).join(' · ')}
            </Text>
            {!!post.place && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="place" size={13} color={c.textMuted} />
                <Text variant="small" muted numberOfLines={1} style={{ flexShrink: 1 }}>{post.place}</Text>
              </View>
            )}
          </View>
        </Tap>
        {!grouped && !!post.category && (
          <View style={{ maxWidth: 120 }}>
            <CategoryChip category={category} />
          </View>
        )}
        {authorId === me && <CircleButton size={40} icon="more-horiz" label="Post options" onPress={() => onMore(post)} />}
      </View>

      {post.song && (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
          <PostSong song={post.song} id={post._id} />
        </View>
      )}

      {(!grouped || !!post.description) && (
        <View style={{ paddingHorizontal: space.xl, gap: space.xs }}>
          {!grouped && <Text variant="title">{post.taskTitle}</Text>}
          {!!post.description && <Notes text={post.description} />}
        </View>
      )}

      {images.length > 0 && (
        <View style={{ margin: PHOTO_INSET, marginTop: space.md }}>
          <PhotoCarousel
            images={images}
            width={photoWidth}
            height={photoHeight}
            onPress={(i) => onPhoto(images, i)}
            onDoublePress={doubleTapLike}
            onPageChange={grouped ? setPhoto : undefined}
          />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: photoHeight, alignItems: 'center', justifyContent: 'center' }, burstStyle]}>
            <Icon name="favorite" size={104} color="#FFFFFF" />
          </Animated.View>
        </View>
      )}

      {grouped && <TaskList tasks={tasks} mine={authorId === me} photo={images.length > 0 ? photo : null} />}

      <View style={{ flexDirection: 'row', gap: space.sm, padding: space.lg, paddingTop: images.length && !grouped ? space.xs : space.lg }}>
        <Action
          icon={liked ? 'favorite' : 'favorite-border'}
          color={liked ? c.danger : undefined}
          count={post.likes ?? 0}
          selected={liked}
          label={`${liked ? 'Unlike' : 'Like'}, ${post.likes ?? 0} likes`}
          onPress={() => onLike(post)}
        />
        <Action
          icon="chat-bubble-outline"
          count={post.comments?.length ?? 0}
          label={`Comments, ${post.comments?.length ?? 0}`}
          onPress={() => onComments(post)}
        />
      </View>
    </Panel>
  );
});

/** The tasks in a post. The one whose photo is showing stands out and shows its notes; tasks without photos always do. */
function TaskList({ tasks, mine, photo }: { tasks: PostTask[]; mine: boolean; photo: number | null }) {
  const { c, tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  let seen = 0;
  const rows = tasks.map((t) => {
    const first = seen;
    seen += t.images.length;
    return { t, active: photo !== null && photo >= first && photo < seen };
  });
  // The photo's task moves to the top, so its notes are right under it
  const ordered = [...rows.filter((r) => r.active), ...rows.filter((r) => !r.active)];
  return (
    <View style={{ gap: 4, paddingHorizontal: space.sm, paddingTop: space.sm }}>
      {ordered.map(({ t, active }) => {
        const category = mine ? byKey(t.category) : postCategory(t);
        return (
          <Animated.View key={t.taskId} layout={LinearTransition.duration(260)} style={{ gap: space.sm, padding: space.sm, borderRadius: radius.md, backgroundColor: active ? c.circle : 'transparent' }}>
            <View
              accessible
              accessibilityLabel={`${t.taskTitle}, ${category.name}, ${formatRange(t.timeRange, use24h)}${active ? ', photo showing' : ''}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
                <Icon name={categoryIcon(category.icon)} size={18} color={onTint(category.color)} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="subtitle" numberOfLines={2}>{t.taskTitle}</Text>
                <Text variant="small" muted numberOfLines={1}>{`${category.name} · ${formatRange(t.timeRange, use24h)}`}</Text>
              </View>
            </View>
            {!!t.description && (active || !t.images.length) && (
              <View style={{ paddingHorizontal: space.sm, paddingBottom: 4 }}>
                <Notes text={t.description} />
              </View>
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

function Action({ icon, count, label, color, selected, onPress }: {
  icon: IconName; count: number; label: string; color?: string; selected?: boolean; onPress: () => void;
}) {
  const { c } = useTheme();
  return (
    <Tap
      haptic
      scaleTo={0.9}
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 16, borderRadius: radius.full, backgroundColor: c.circle }}
    >
      <Icon name={icon} size={20} color={color} />
      <Text variant="label">{count}</Text>
    </Tap>
  );
}

function Notes({ text }: { text: string }) {
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <View>
      {/* Invisible full copy, only to learn whether the text needs "more". */}
      <Text
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={{ position: 'absolute', left: 0, right: 0, opacity: 0 }}
        onTextLayout={(e) => setLong(e.nativeEvent.lines.length > NOTE_LINES)}
      >
        {text}
      </Text>
      <Text numberOfLines={open ? undefined : NOTE_LINES}>{text}</Text>
      {long && (
        <Tap hitSlop={12} onPress={() => setOpen(!open)} accessibilityLabel={open ? 'Show less' : 'Show more'} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
          <Text variant="label" muted>{open ? 'less' : 'more'}</Text>
        </Tap>
      )}
    </View>
  );
}
