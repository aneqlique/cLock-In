import { ActivityIndicator, View } from 'react-native';
import { Icon } from '@/components/buttons';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { IconName } from '@/lib/categories';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { useRelationActions } from './people';

/** Follow, Requested, Following or Friends, depending on where you two stand. */
export function FollowButton({ person, large }: { person: Person; large?: boolean }) {
  const { c } = useTheme();
  const { busy, toggleFollow, unblock } = useRelationActions(person);
  const { following, followsYou, friends, blocked } = person.relation;

  const [label, icon]: [string, IconName] = blocked
    ? ['Unblock', 'block']
    : friends
      ? ['Friends', 'favorite']
      : following === 'accepted'
        ? ['Following', 'check']
        : following === 'pending'
          ? ['Requested', 'schedule']
          : [followsYou === 'accepted' ? 'Follow back' : 'Follow', 'person-add'];
  const solid = !blocked && following === 'none';
  const bg = solid ? c.accent : friends ? c.sage : c.circle;
  const fg = solid ? c.onAccent : friends ? c.onSage : c.text;

  return (
    <Tap
      haptic
      disabled={busy}
      onPress={blocked ? unblock : toggleFollow}
      accessibilityLabel={`${label}, @${person.username}`}
      accessibilityState={{ busy, selected: !solid }}
      style={{
        minHeight: large ? 56 : 44, minWidth: large ? undefined : 104, alignSelf: large ? 'stretch' : 'auto',
        paddingHorizontal: 16, borderRadius: radius.full, backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
      }}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {large && <Icon name={icon} size={20} color={fg} />}
          <Text variant={large ? 'subtitle' : 'label'} color={fg}>{label}</Text>
        </View>
      )}
    </Tap>
  );
}
