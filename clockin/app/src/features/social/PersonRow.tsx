import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { CircleButton, Icon } from '@/components/buttons';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { Person } from '@/lib/types';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { FollowButton } from './FollowButton';
import { useRelationActions } from './people';

export const fullName = (p: { firstName: string; lastName: string; username: string }) =>
  `${p.firstName} ${p.lastName}`.trim() || p.username;

/** Someone in a list. Tap to open their profile. */
export function PersonRow({ person, right }: { person: Person; right?: ReactNode }) {
  const { c } = useTheme();
  const router = useRouter();
  const { _id: me } = useUser();
  const isMe = person._id === me;
  const name = fullName(person);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.panel }}>
      <Tap
        scaleTo={0.98}
        accessibilityLabel={`${name}, @${person.username}`}
        accessibilityHint="Opens the profile"
        onPress={() => (isMe ? router.navigate('/profile') : router.push({ pathname: '/user/[id]', params: { id: person._id } }))}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <Avatar uri={person.profilePicture} name={name} size={50} />
        <View style={{ flex: 1 }}>
          <Text variant="subtitle" numberOfLines={1}>{name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            {person.isPrivate && <Icon name="lock-outline" size={12} color={c.textMuted} />}
            <Text variant="small" muted numberOfLines={1} style={{ flexShrink: 1 }}>@{person.username}</Text>
          </View>
        </View>
      </Tap>
      {right ?? (!isMe && <FollowButton person={person} />)}
    </View>
  );
}

/** Someone who asked to follow you. */
export function RequestRow({ person }: { person: Person }) {
  const { c } = useTheme();
  const { busy, accept, decline } = useRelationActions(person);
  return (
    <PersonRow
      person={person}
      right={
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <CircleButton size={44} icon="close" label={`Decline @${person.username}`} disabled={busy} onPress={decline} />
          <CircleButton size={44} icon="check" label={`Accept @${person.username}`} active disabled={busy} onPress={accept} />
        </View>
      }
    />
  );
}
