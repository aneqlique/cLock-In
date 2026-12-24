import type { PropsWithChildren, ReactNode } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardAvoidingView, KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CircleButton } from './buttons';
import { ToastHost } from './feedback';
import { Tap } from './Tap';
import { Text } from './Text';

type Props = PropsWithChildren<{
  visible: boolean;
  onClose: () => void;
  title: string;
  /** "full" is a page-high sheet for forms; "fit" hugs its content, for short choices. */
  size?: 'full' | 'fit';
  /** Text button at the top right, e.g. Save */
  action?: { label: string; onPress: () => void; loading?: boolean };
  /** Replaces the top-right corner, e.g. extra circle buttons */
  headerRight?: ReactNode;
  /** Stays above the keyboard */
  footer?: ReactNode;
  /** Set false when the content scrolls by itself (FlatList) */
  scroll?: boolean;
}>;

/**
 * Bottom sheet. Render it conditionally or with `visible`; a sheet opened from
 * another sheet must be rendered inside that sheet's children.
 */
export function Sheet(props: Props) {
  const full = props.size !== 'fit';
  const { c } = useTheme();
  return (
    <Modal
      visible={props.visible}
      onRequestClose={props.onClose}
      animationType="slide"
      transparent={!full}
      // Otherwise white shows at the rounded corners in dark mode
      backdropColor={full ? c.bg : undefined}
      presentationStyle={full ? 'pageSheet' : 'overFullScreen'}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <KeyboardProvider>
            <Body {...props} full={full} />
          </KeyboardProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

function Body({ onClose, title, action, headerRight, footer, scroll = true, full, children }: Props & { full: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  // Full sheets reach the status bar on Android; on iOS they start below it
  const top = full && Platform.OS === 'android' ? insets.top : 0;
  const bottom = Math.max(insets.bottom, space.lg);
  const content = scroll ? (
    <ScrollView
      // Reaches up behind the title panel, so its round corners don't sit on a plain background
      style={{ flexGrow: full ? 1 : 0, flexShrink: 1, marginTop: -radius.lg }}
      contentContainerStyle={{ padding: space.lg, paddingTop: space.lg + radius.lg, paddingBottom: footer ? space.lg : bottom, gap: space.xs }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: full ? 1 : undefined, flexShrink: 1 }}>{children}</View>
  );

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      {!full && (
        <Pressable accessible={false} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop }]} />
      )}
      <KeyboardAvoidingView
        behavior="padding"
        automaticOffset
        style={{
          flex: full ? 1 : undefined, maxHeight: '92%', ...(full && { maxHeight: '100%' }), backgroundColor: c.bg,
          borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, overflow: 'hidden',
        }}
      >
        <View style={{ zIndex: 1, margin: space.sm, marginTop: space.sm + top, marginBottom: 0, padding: 10, borderRadius: radius.lg, backgroundColor: c.panel, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ minWidth: 76, alignItems: 'flex-start' }}>
            <CircleButton icon="close" label="Close" size={44} onPress={onClose} />
          </View>
          <Text variant="subtitle" center numberOfLines={1} style={{ flex: 1 }}>{title}</Text>
          <View style={{ minWidth: 76, alignItems: 'flex-end' }}>
            {headerRight ??
              (action && (
                <Tap
                  haptic
                  disabled={action.loading}
                  onPress={action.onPress}
                  style={{ minHeight: 44, minWidth: 68, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent }}
                >
                  {action.loading ? <ActivityIndicator color={c.onAccent} /> : <Text variant="label" color={c.onAccent}>{action.label}</Text>}
                </Tap>
              ))}
          </View>
        </View>
        {content}
        {footer && <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: bottom }}>{footer}</View>}
      </KeyboardAvoidingView>
      <ToastHost bottom={footer ? 72 : 0} />
    </View>
  );
}

/** One row of a "fit" sheet: icon, label and optional hint. */
export function SheetOption({ icon, label, hint, onPress, danger }: {
  icon: Parameters<typeof CircleButton>[0]['icon']; label: string; hint?: string; onPress: () => void; danger?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Tap haptic onPress={onPress} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.panel }}>
      <View pointerEvents="none">
        <CircleButton icon={icon} label="" size={44} iconColor={danger ? c.danger : undefined} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="subtitle" color={danger ? c.danger : undefined}>{label}</Text>
        {hint && <Text variant="small" muted>{hint}</Text>}
      </View>
    </Tap>
  );
}
