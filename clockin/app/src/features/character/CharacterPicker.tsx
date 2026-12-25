import { View } from 'react-native';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { CharacterKind } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CharacterPicture } from './Character';

const KINDS: { value: CharacterKind; label: string }[] = [
  { value: 'girl', label: 'Girl' },
  { value: 'boy', label: 'Boy' },
];

/** The two versions of the character side by side. */
export function CharacterPicker({ value = 'boy', onChange, width = 110 }: { value?: CharacterKind; onChange: (kind: CharacterKind) => void; width?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {KINDS.map((kind) => {
        const on = kind.value === value;
        return (
          <Tap
            key={kind.value}
            haptic
            accessibilityLabel={`${kind.label} character`}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(kind.value)}
            style={{ flex: 1, alignItems: 'center', gap: space.sm, paddingVertical: space.lg, borderRadius: radius.md, borderWidth: 2, borderColor: on ? c.sand : 'transparent', backgroundColor: on ? c.sandSoft : c.circle }}
          >
            <CharacterPicture kind={kind.value} outfit="free" width={width} />
            <Text variant="label">{kind.label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}
