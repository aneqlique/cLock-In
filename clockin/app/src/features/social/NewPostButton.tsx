import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/buttons';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { ComposeSheet } from './ComposeSheet';

/** The wide "+" pill that starts a post. */
export function NewPostButton() {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tap
        haptic
        accessibilityLabel="New post"
        onPress={() => setOpen(true)}
        style={{ height: 64, borderRadius: radius.full, backgroundColor: c.sandSoft, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm }}
      >
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.sand, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="add" size={26} color={c.onSand} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="subtitle">New post</Text>
          <Text variant="small" muted>Share one or more finished tasks</Text>
        </View>
      </Tap>
      <ComposeSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
