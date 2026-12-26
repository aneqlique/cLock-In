import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import type { IconName } from '@/lib/categories';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space } from '@/theme/tokens';
import { Tap } from './Tap';
import { Text } from './Text';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const { c } = useTheme();
  return <MaterialIcons name={name} size={size} color={color ?? c.text} />;
}

/** Round icon button. `active` makes it the solid accent. */
export function CircleButton({
  icon, children, label, hint, onPress, onLongPress, size = 48, active, color, iconColor, dot, disabled, style,
}: {
  icon?: IconName;
  /** Drawn in place of an icon */
  children?: ReactNode;
  /** Read by screen readers */
  label: string;
  hint?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  size?: number;
  active?: boolean;
  color?: string;
  iconColor?: string;
  /** Small status dot in this color */
  dot?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <Tap
      haptic
      scaleTo={0.9}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ selected: active, disabled }}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[
        {
          width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
          backgroundColor: color ?? (active ? c.accent : c.circle),
        },
        style,
      ]}
    >
      {children ?? (icon && <Icon name={icon} size={size * 0.46} color={iconColor ?? (active ? c.onAccent : c.text)} />)}
      {dot && (
        <View
          style={{ position: 'absolute', top: 0, right: 2, width: 11, height: 11, borderRadius: 6, backgroundColor: dot }}
        />
      )}
    </Tap>
  );
}

/** Large pill button. */
export function Button({
  label, onPress, icon, loading, disabled, variant = 'primary', color, textColor, style,
}: {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Instead of the variant's colors */
  color?: string;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const colors = { primary: [c.accent, c.onAccent], secondary: [c.circle, c.text], danger: [c.danger, c.onDanger] }[variant];
  const bg = color ?? colors[0];
  const fg = textColor ?? colors[1];
  return (
    <Tap
      haptic
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        {
          minHeight: 56, borderRadius: radius.full, paddingHorizontal: space.xl, backgroundColor: bg,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={fg} />}
          <Text variant="subtitle" color={fg}>{label}</Text>
        </>
      )}
    </Tap>
  );
}

/** Pill filter. The selected one is sand by default, or accent. */
export function Chip({
  label, selected, onPress, icon, count, tone = 'sand', color, textColor, selectedTextColor,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Little count bubble on the corner */
  count?: number;
  tone?: 'sand' | 'accent';
  /** Overrides the selected fill, e.g. a category tint */
  color?: string;
  textColor?: string;
  /** Text on `color` while selected */
  selectedTextColor?: string;
}) {
  const { c } = useTheme();
  const bg = selected ? (color ?? (tone === 'sand' ? c.sand : c.accent)) : c.circle;
  const fg = selected ? (selectedTextColor ?? (color || tone === 'sand' ? c.onSand : c.onAccent)) : (textColor ?? c.text);
  return (
    <Tap haptic accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}>
      <View
        style={{
          minHeight: 44, borderRadius: radius.full, paddingHorizontal: 18, backgroundColor: bg,
          flexDirection: 'row', alignItems: 'center', gap: 7,
        }}
      >
        {icon && <Icon name={icon} size={17} color={fg} />}
        <Text variant="label" color={fg}>{label}</Text>
      </View>
      {count !== undefined && (
        <View
          style={{
            position: 'absolute', top: -5, right: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5,
            alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? c.accent : c.outline,
          }}
        >
          <Text variant="tiny" color={selected ? c.onAccent : palette.ink}>{count}</Text>
        </View>
      )}
    </Tap>
  );
}

/** Small status badge. */
export function Badge({ label, icon, color, textColor }: { label: string; icon?: IconName; color?: string; textColor?: string }) {
  const { c } = useTheme();
  const fg = textColor ?? (color ? c.text : c.onSage);
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, borderRadius: radius.full,
        paddingHorizontal: 11, paddingVertical: 6, backgroundColor: color ?? c.sage,
      }}
    >
      {icon && <Icon name={icon} size={13} color={fg} />}
      <Text variant="tiny" color={fg}>{label}</Text>
    </View>
  );
}

/** Pill switcher between a few options. */
export function Segmented<T extends string>({
  options, value, onChange,
}: {
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.circle, borderRadius: radius.full, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        const fg = on ? c.onAccent : c.text;
        return (
          <Tap
            key={o.value}
            haptic
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1, minHeight: 44, borderRadius: radius.full, backgroundColor: on ? c.accent : 'transparent',
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            {o.icon && <Icon name={o.icon} size={17} color={fg} />}
            <Text variant="label" color={fg}>{o.label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Horizontal, edge-to-edge row for chips. */
export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.xl, paddingVertical: 6 }}
      style={{ marginHorizontal: -space.xl, flexGrow: 0 }}
    >
      {children}
    </ScrollView>
  );
}
