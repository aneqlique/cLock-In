import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { CircleButton, Segmented } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { CONNECTIONS, isConnection, PeopleList } from '@/features/social/ConnectionList';
import { useConnections, type Connection } from '@/features/social/people';
import { space } from '@/theme/tokens';

/** Someone else's friends, following and followers. */
export default function ConnectionsScreen() {
  const router = useRouter();
  const { id, tab: first, username } = useLocalSearchParams<{ id: string; tab?: string; username?: string }>();
  const [tab, setTab] = useState<Connection>(isConnection(first) ? first : 'friends');
  const query = useConnections(id, tab);
  return (
    <Screen
      tabs={false}
      header={<HeaderPanel title={username ? `@${username}` : 'People'} left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
    >
      <Panel padded={false} style={{ padding: space.sm }}>
        <Segmented options={CONNECTIONS} value={tab} onChange={setTab} />
      </Panel>
      <PeopleList query={query} empty={{ icon: 'people-outline', title: 'Nobody here yet' }} />
    </Screen>
  );
}
