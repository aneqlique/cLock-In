import * as Haptics from 'expo-haptics';
import { memo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { Panel } from '@/components/Panel';
import { PhotoCarousel } from '@/components/photos/PhotoCarousel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { postCategory, type IconName } from '@/lib/categories';
import { formatRange, timeAgo } from '@/lib/dates';
import type { Post } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { authorIdOf } from './posts';

const NOTE_LINES = 3;
const PHOTO_INSET = space.sm;

type Props = {
  post: Post;
  onLike: (post: Post) => void;
  onComments: (post: Post) => void;
  onPhoto: (images: string[], index: number) => void;
};

/** One shared journal entry, on the Feed and on profiles. */
export const PostCard = memo(function PostCard({ post, onLike, onComments, onPhoto }: Props) {
  const { c } = useTheme();
  const { _id: me } = useUser();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const { width } = useWindowDimensions();
  const author = typeof post.userId === 'object' ? post.userId : null;
  const username = post.username || author?.username || 'User';
  const liked = post.likedBy?.includes(me) ?? false;
  const images = post.images ?? [];
  // Your own posts follow your live categories; others carry a snapshot.
  const category = authorIdOf(post) === me ? byKey(post.category) : postCategory(post);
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

  const photoWidth = width - space.xs * 2 - PHOTO_INSET * 2;
  const photoHeight = Math.round(photoWidth * 0.92);
  return (
    <Panel padded={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, paddingBottom: space.md }}>
        <Avatar uri={post.profilePicture || author?.profilePicture} name={username} size={46} />
        <View style={{ flex: 1 }}>
          <Text variant="subtitle" numberOfLines={1}>{username}</Text>
          <Text variant="small" muted numberOfLines={1}>
            {[timeAgo(post.createdAt), formatRange(post.timeRange, use24h)].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {!!post.category && (
          <View style={{ maxWidth: 120 }}>
            <CategoryChip category={category} />
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: space.xl, gap: space.xs }}>
        <Text variant="title">{post.taskTitle}</Text>
        {!!post.description && <Notes text={post.description} />}
      </View>

      {images.length > 0 && (
        <View style={{ margin: PHOTO_INSET, marginTop: space.md }}>
          <PhotoCarousel
            images={images}
            width={photoWidth}
            height={photoHeight}
            onPress={(i) => onPhoto(images, i)}
            onDoublePress={doubleTapLike}
          />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: photoHeight, alignItems: 'center', justifyContent: 'center' }, burstStyle]}>
            <Icon name="favorite" size={104} color="#FFFFFF" />
          </Animated.View>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: space.sm, padding: space.lg, paddingTop: images.length ? space.xs : space.lg }}>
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
