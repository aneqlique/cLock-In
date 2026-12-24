import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Creature } from '@/components/Creature';
import { Panel } from '@/components/Panel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

type Props = {
  title: string;
  subtitle: string;
  creatureWidth: number;
  children: ReactNode;
  /** "Don't have an account? Sign up" */
  question: string;
  link: string;
  onLink: () => void;
};

/** Shared shell of Login and Register: the creature on top, the form in a panel below. */
export function AuthPage({ title, subtitle, creatureWidth, children, question, link, onLink }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAwareScrollView
        bottomOffset={space.xxl}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, padding: space.xs, paddingTop: insets.top + space.xs, paddingBottom: insets.bottom + space.md, gap: space.xs }}
      >
        <Panel tone="sand" grain style={{ flexGrow: 1, minHeight: creatureWidth * 1.7, alignItems: 'center', justifyContent: 'center' }}>
          <Creature width={creatureWidth} color={c.text} handColor={c.sandSoft} blink />
        </Panel>
        <Panel style={{ gap: space.lg }}>
          <View style={{ gap: 4 }}>
            <Text variant="h1" accessibilityRole="header">{title}</Text>
            <Text muted>{subtitle}</Text>
          </View>
          {children}
          <Tap onPress={onLink} accessibilityLabel={`${question} ${link}`} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Text muted>{question}</Text>
            <Text variant="label">{link}</Text>
          </Tap>
        </Panel>
      </KeyboardAwareScrollView>
    </View>
  );
}
