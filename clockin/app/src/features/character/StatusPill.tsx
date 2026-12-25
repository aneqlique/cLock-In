import { View } from 'react-native';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';

/** What someone is up to right now. */
export function StatusPill({ label }: { label: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityLabel={`Right now: ${label}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: c.circle }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.sand }} />
      <Text variant="label" numberOfLines={1}>{label}</Text>
    </View>
  );
}
