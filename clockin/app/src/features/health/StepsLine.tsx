import { View } from 'react-native';
import { Chip, CircleButton, Icon } from '@/components/buttons';
import { Text } from '@/components/Text';
import { dateKey } from '@/lib/dates';
import { useNow } from '@/state/data';
import { formatSteps, useSteps, useStepsChoice } from '@/state/steps';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Today's steps, under the clock. Asks once whether to count them. */
export function StepsLine() {
  const { c } = useTheme();
  const { choice, choose } = useStepsChoice();
  const today = dateKey(useNow());
  const steps = useSteps()?.[today];
  if (choice !== 'ask' && steps === undefined) return null;
  const asking = steps === undefined;
  return (
    <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md }}>
      <Icon name="directions-walk" size={18} color={c.textMuted} />
      <Text variant="label" style={{ flex: 1 }}>{asking ? 'Count your steps?' : `${formatSteps(steps)} today`}</Text>
      {asking && (
        <>
          <Chip label="Turn on" tone="accent" selected onPress={() => void choose(true)} />
          <CircleButton size={44} icon="close" label="No thanks" onPress={() => void choose(false)} />
        </>
      )}
    </View>
  );
}
