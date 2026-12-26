import { Panel } from '@/components/Panel';
import { Text } from '@/components/Text';
import { dateKey } from '@/lib/dates';
import { formatSteps, useSteps } from '@/state/steps';

/** The steps of these days together, with the average when there are several. */
export function StepsPanel({ days }: { days: Date[] }) {
  const steps = useSteps();
  const known = days.map((d) => steps?.[dateKey(d)]).filter((n) => n !== undefined);
  if (!known.length) return null;
  const total = known.reduce((sum, n) => sum + n, 0);
  return (
    <Panel style={{ gap: 2 }}>
      <Text variant="label" muted>Walking</Text>
      <Text variant="title">{formatSteps(total)}</Text>
      {known.length > 1 && <Text variant="small" muted>{`About ${formatSteps(Math.round(total / known.length))} a day`}</Text>}
    </Panel>
  );
}
