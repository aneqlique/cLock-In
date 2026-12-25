import { useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { fullName } from '@/lib/people';
import type { Tagged } from '@/lib/types';
import { useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { MY_EMPTY } from './ConnectionList';
import { useConnections } from './people';

/** Search appears once the list gets long */
const LONG = 7;

/** Your friends, to pick from. With `selected`, each row gets a tick. `extra` people are always listed. */
export function FriendList({ selected, extra = [], onPress }: { selected?: string[]; extra?: Tagged[]; onPress: (friend: Tagged) => void }) {
  const { _id: me } = useUser();
  const query = useConnections(me, 'friends');
  const [text, setText] = useState('');

  if (query.isPending) return [0, 1, 2].map((i) => <Skeleton key={i} height={74} />);
  if (query.isError) {
    return <EmptyState icon="cloud-off" title="Couldn't load your friends" message={errorMessage(query.error)} actionLabel="Try again" onAction={() => void query.refetch()} />;
  }
  const friends: Tagged[] = [...query.data, ...extra.filter((p) => !query.data.some((f) => f._id === p._id))];
  if (!friends.length) return <EmptyState {...MY_EMPTY.friends} />;
  const search = text.trim().toLowerCase();
  const shown = friends.filter((f) => `${fullName(f)} ${f.username}`.toLowerCase().includes(search));
  return (
    <>
      {friends.length > LONG && (
        <Field icon="search" placeholder="Search your friends" value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
      )}
      {shown.map((f) => <FriendRow key={f._id} friend={f} selected={selected?.includes(f._id)} onPress={() => onPress(f)} />)}
      {!shown.length && <Text muted center style={{ padding: space.xl }}>No friend with that name.</Text>}
    </>
  );
}

export function FriendRow({ friend, selected, onPress }: { friend: Tagged; selected?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const name = fullName(friend);
  return (
    <Tap
      haptic
      scaleTo={0.98}
      accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      accessibilityLabel={`${name}, @${friend.username}`}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderCurve: 'continuous',
        backgroundColor: c.panel, borderWidth: 2, borderColor: selected ? c.accent : 'transparent',
      }}
    >
      <Avatar uri={friend.profilePicture} name={name} size={46} />
      <View style={{ flex: 1 }}>
        <Text variant="subtitle" numberOfLines={1}>{name}</Text>
        <Text variant="small" muted numberOfLines={1}>@{friend.username}</Text>
      </View>
      {selected !== undefined && <Icon name={selected ? 'check-circle' : 'radio-button-unchecked'} size={26} color={selected ? c.accent : c.outline} />}
    </Tap>
  );
}
