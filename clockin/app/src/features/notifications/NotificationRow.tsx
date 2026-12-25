import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { IconName } from '@/lib/categories';
import { timeAgo } from '@/lib/dates';
import type { Notification } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';

const about = (title?: string) => (title ? ` “${title}”` : '');
const KINDS: Record<Notification['kind'], { icon: IconName; says: (n: Notification) => string }> = {
  follow: { icon: 'person-add', says: () => 'started following you' },
  accepted: { icon: 'check', says: () => 'accepted your follow request' },
  like: { icon: 'favorite', says: (n) => `liked your post${about(n.title)}` },
  comment: { icon: 'chat-bubble', says: (n) => `commented on${about(n.title) || ' your post'}` },
  tag: { icon: 'group', says: (n) => `tagged you in${about(n.title) || ' a post'}` },
  moment: { icon: 'photo-camera', says: (n) => `shared a moment${about(n.title)}` },
};

export function NotificationRow({ item, isNew, onPress }: { item: Notification; isNew: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const { icon, says } = KINDS[item.kind];
  const text = says(item);
  const time = timeAgo(item.createdAt);
  return (
    <Tap
      scaleTo={0.98}
      accessibilityLabel={`${isNew ? 'New. ' : ''}${item.from.username} ${text}. ${item.text ?? ''} ${time}`}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 76,
        borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: isNew ? c.sandSoft : c.panel,
      }}
    >
      <View>
        <Avatar uri={item.from.profilePicture} name={item.from.username} size={50} />
        <View style={{ position: 'absolute', right: -4, bottom: -3, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, borderWidth: 2, borderColor: isNew ? c.sandSoft : c.panel }}>
          <Icon name={icon} size={11} color={c.onAccent} />
        </View>
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text numberOfLines={3}>
          <Text style={{ fontFamily: fonts.bold }}>{item.from.username}</Text> {text}
        </Text>
        {!!item.text && <Text muted numberOfLines={2}>{item.text}</Text>}
        <Text variant="small" muted>{time}</Text>
      </View>
      {!!item.image && <Photo uri={item.image} style={{ width: 50, height: 50, borderRadius: radius.sm }} />}
    </Tap>
  );
}
