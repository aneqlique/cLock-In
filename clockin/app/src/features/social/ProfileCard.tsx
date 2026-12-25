import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { CharacterPicture } from '@/features/character/Character';
import { StatusPill } from '@/features/character/StatusPill';
import type { Look } from '@/lib/character';
import { fullName } from '@/lib/people';
import type { Person } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export type StatItem = { label: string; value?: number; onPress?: () => void };

/** The big panel on top of a profile: photo, name, bio, numbers and buttons. */
export function ProfileCard({ person, note, look, stats, corner, children }: {
  person: Pick<Person, 'firstName' | 'lastName' | 'username' | 'profilePicture' | 'bio' | 'isPrivate'>;
  /** Small line under the username */
  note?: string;
  /** Their character, when you may see what they're up to */
  look?: Look | null;
  /** Rows of numbers */
  stats: StatItem[][];
  /** Small button in the top right corner */
  corner?: ReactNode;
  children?: ReactNode;
}) {
  const { c } = useTheme();
  const name = fullName(person);
  return (
    <Panel grain style={{ alignItems: 'center' }}>
      <View>
        <Avatar uri={person.profilePicture} name={name} size={104} />
        {look && (
          <View style={{ position: 'absolute', left: 74, bottom: -10 }}>
            <CharacterPicture kind={look.kind} outfit={look.outfit} width={72} />
          </View>
        )}
      </View>
      {corner && <View style={{ position: 'absolute', top: space.md, right: space.md }}>{corner}</View>}
      <Text variant="h1" center style={{ marginTop: space.md }}>{name}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {person.isPrivate && (
          <View accessible accessibilityLabel="Private account">
            <Icon name="lock-outline" size={15} color={c.textMuted} />
          </View>
        )}
        <Text muted>@{person.username}{note ? ` · ${note}` : ''}</Text>
      </View>
      {look && <View style={{ marginTop: space.md }}><StatusPill label={look.label} /></View>}
      {!!person.bio && <Text center style={{ marginTop: space.md }}>{person.bio}</Text>}
      <View style={{ alignSelf: 'stretch', gap: space.xs, marginTop: space.lg }}>
        {stats.map((row, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.xs }}>
            {row.map((s) => <Stat key={s.label} {...s} />)}
          </View>
        ))}
        {children}
      </View>
    </Panel>
  );
}

function Stat({ value, label, onPress }: StatItem) {
  const { c } = useTheme();
  const style = { flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radius.md, backgroundColor: c.circle } as const;
  const body = (
    <>
      <Text variant="title">{value ?? '–'}</Text>
      <Text variant="small" muted numberOfLines={1}>{label}</Text>
    </>
  );
  return onPress ? (
    <Tap haptic onPress={onPress} accessibilityLabel={`${value ?? ''} ${label}`} style={style}>{body}</Tap>
  ) : (
    <View accessible style={style}>{body}</View>
  );
}
