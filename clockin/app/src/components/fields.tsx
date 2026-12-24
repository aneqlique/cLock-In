import DateTimePicker from '@react-native-community/datetimepicker';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Switch as RNSwitch, TextInput, View, type TextInputProps } from 'react-native';
import type { IconName } from '@/lib/categories';
import { formatMinutes } from '@/lib/dates';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';
import { Button, CircleButton, Icon } from './buttons';
import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Text } from './Text';

export function FieldLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm, paddingHorizontal: 4 }}>
      <Text variant="label" muted>{children}</Text>
      {right}
    </View>
  );
}

type FieldProps = TextInputProps & { label?: string; icon?: IconName; error?: string | null; right?: ReactNode; ref?: ComponentProps<typeof TextInput>['ref'] };

/** Text input on a panel. Pass `secureTextEntry` for passwords to get a show/hide button. */
export function Field({ label, icon, error, right, style, secureTextEntry, multiline, ref, ...rest }: FieldProps) {
  const { c, dark } = useTheme();
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View>
      {label && <FieldLabel>{label}</FieldLabel>}
      <View
        style={{
          flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 54, paddingHorizontal: 18,
          borderRadius: multiline ? radius.md : 27, backgroundColor: c.circle,
          borderWidth: 1.5, borderColor: error ? c.danger : focused ? c.accent : 'transparent',
        }}
      >
        {icon && <Icon name={icon} size={19} color={c.textMuted} />}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={c.textMuted}
          selectionColor={c.sand}
          keyboardAppearance={dark ? 'dark' : 'light'}
          maxFontSizeMultiplier={1.4}
          multiline={multiline}
          {...rest}
          secureTextEntry={secureTextEntry && !shown}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          style={[
            { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: c.text, paddingVertical: 14 },
            multiline && { minHeight: 84, textAlignVertical: 'top' },
            style,
          ]}
        />
        {secureTextEntry && (
          <Tap hitSlop={12} accessibilityLabel={shown ? 'Hide password' : 'Show password'} onPress={() => setShown(!shown)}>
            <Icon name={shown ? 'visibility-off' : 'visibility'} size={20} color={c.textMuted} />
          </Tap>
        )}
        {right}
      </View>
      {error && <Text variant="small" color={c.danger} style={{ marginTop: 6, marginLeft: 18 }}>{error}</Text>}
    </View>
  );
}

/** Red box for form errors. */
export function ErrorNote({ message }: { message: string | null }) {
  const { c } = useTheme();
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="assertive" style={{ flexDirection: 'row', gap: space.sm, padding: space.lg, borderRadius: radius.md, backgroundColor: `${c.danger}1A` }}>
      <Icon name="error-outline" size={20} color={c.danger} />
      <Text color={c.danger} style={{ flex: 1 }}>{message}</Text>
    </View>
  );
}

export function Toggle({ value, onChange, label, disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ true: c.accent, false: c.outline }}
      thumbColor={value ? c.onAccent : '#FFFFFF'}
      ios_backgroundColor={c.outline}
      style={{ alignSelf: 'center' }}
    />
  );
}

/** Settings-style row: circle icon, title, hint and something on the right. */
export function Row({ icon, title, hint, right, onPress, danger, disabled }: {
  icon: IconName; title: string; hint?: string; right?: ReactNode; onPress?: () => void; danger?: boolean; disabled?: boolean;
}) {
  const { c } = useTheme();
  const body = (
    <>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.circle, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={danger ? c.danger : c.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="subtitle" color={danger ? c.danger : undefined}>{title}</Text>
        {hint && <Text variant="small" muted>{hint}</Text>}
      </View>
      {right ?? (onPress && !danger && <Icon name="chevron-right" color={c.textMuted} />)}
    </>
  );
  const style = { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, paddingVertical: 6, opacity: disabled ? 0.45 : 1 } as const;
  return onPress ? (
    <Tap haptic scaleTo={0.98} accessibilityLabel={title} accessibilityHint={hint} disabled={disabled} onPress={onPress} style={style}>{body}</Tap>
  ) : (
    <View style={style}>{body}</View>
  );
}

/** Tappable time. `value` is minutes since midnight. */
export function TimeField({ label, value, onChange, icon }: { label: string; value: number; onChange: (minutes: number) => void; icon: IconName }) {
  const { c } = useTheme();
  const use24h = useUse24h();
  const [open, setOpen] = useState(false);
  const text = formatMinutes(value, use24h);
  return (
    <View style={{ flex: 1 }}>
      <Tap haptic accessibilityLabel={`${label}, ${text}`} onPress={() => setOpen(true)} style={{ backgroundColor: c.circle, borderRadius: radius.md, padding: space.lg, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name={icon} size={15} color={c.textMuted} />
          <Text variant="small" muted>{label}</Text>
        </View>
        <Text variant="title">{text}</Text>
      </Tap>
      <PickerSheet
        title={label}
        mode="time"
        open={open}
        value={new Date(2000, 0, 1, 0, value)}
        onClose={() => setOpen(false)}
        onPick={(d) => onChange(d.getHours() * 60 + d.getMinutes())}
      />
    </View>
  );
}

/** Date or time picker in a small sheet (the system dialog on Android). */
export function PickerSheet({ open, onClose, onPick, value, title, mode, min, max }: {
  open: boolean; onClose: () => void; onPick: (d: Date) => void; value: Date; title: string; mode: 'date' | 'time'; min?: Date; max?: Date;
}) {
  if (!open) return null;
  return <Picker {...{ onClose, onPick, value, title, mode, min, max }} />;
}

function Picker({ onClose, onPick, value, title, mode, min, max }: Omit<Parameters<typeof PickerSheet>[0], 'open'>) {
  const { c, dark } = useTheme();
  const use24h = useUse24h();
  const [draft, setDraft] = useState(value);
  const common = { mode, minimumDate: min, maximumDate: max } as const;
  if (Platform.OS === 'android') {
    return (
      <DateTimePicker
        {...common}
        value={value}
        is24Hour={use24h}
        onValueChange={(_, d) => { onClose(); onPick(d); }}
        onDismiss={onClose}
      />
    );
  }
  return (
    <Sheet visible size="fit" title={title} onClose={onClose} footer={<Button label="Done" onPress={() => { onClose(); onPick(draft); }} />}>
      <DateTimePicker
        {...common}
        value={draft}
        display={mode === 'date' ? 'inline' : 'spinner'}
        locale={mode === 'time' ? (use24h ? 'en_GB' : 'en_US') : undefined}
        themeVariant={dark ? 'dark' : 'light'}
        accentColor={mode === 'date' ? c.tintText[1] : undefined}
        onValueChange={(_, d) => setDraft(d)}
        style={{ alignSelf: 'center', width: '100%', height: mode === 'date' ? 340 : 200 }}
      />
    </Sheet>
  );
}

/** Small "‹ title ›" helper used by calendars. */
export const ArrowButton = ({ dir, label, onPress, disabled }: { dir: 'left' | 'right'; label: string; onPress: () => void; disabled?: boolean }) => (
  <CircleButton size={36} icon={dir === 'left' ? 'chevron-left' : 'chevron-right'} label={label} onPress={onPress} disabled={disabled} />
);
