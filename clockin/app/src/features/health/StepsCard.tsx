import { View } from 'react-native';
import { Chip, CircleButton, Icon } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { Text } from '@/components/Text';
import { dateKey } from '@/lib/dates';
import { useNow } from '@/state/data';
import { formatSteps, useSteps, useStepsChoice } from '@/state/steps';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Today's steps on the Clock. Asks once whether to count them. */
export function StepsCard() {
  const { c } = useTheme();
  const { choice, choose } = useStepsChoice();
  const today = dateKey(useNow());
  const steps = useSteps()?.[today];
  if (choice !== 'ask' && steps === undefined) return null;
  return (
    <Panel padded={false} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.circle }}>
        <Icon name="directions-walk" size={19} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="subtitle">{steps === undefined ? 'Count your steps?' : formatSteps(steps)}</Text>
        <Text variant="small" muted>{steps === undefined ? 'They stay on this phone' : 'Today'}</Text>
      </View>
      {steps === undefined && (
        <>
          <Chip label="Turn on" tone="accent" selected onPress={() => void choose(true)} />
          <CircleButton size={44} icon="close" label="No thanks" onPress={() => void choose(false)} />
        </>
      )}
    </Panel>
  );
}
