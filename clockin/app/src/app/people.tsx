import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CircleButton, Segmented } from '@/components/buttons';
import { Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { CONNECTIONS, isConnection, MY_EMPTY, PeopleList } from '@/features/social/ConnectionList';
import { useConnections, useFollowRequests, usePeopleSearch, type Connection } from '@/features/social/people';
import { RequestRow } from '@/features/social/PersonRow';
import { useUser } from '@/state/session';
import { space } from '@/theme/tokens';

/** Find people, answer follow requests and see who you're connected to. */
export default function PeopleScreen() {
  const router = useRouter();
  const user = useUser();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Connection>(isConnection(params.tab) ? params.tab : 'friends');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const requests = useFollowRequests();
  const connections = useConnections(user._id, tab);
  const results = usePeopleSearch(query);
  const [refreshing, setRefreshing] = useState(false);

  // Search once typing pauses
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([requests.refetch(), connections.refetch(), query.length >= 2 && results.refetch()]);
    setRefreshing(false);
  };

  const searching = text.trim().length > 0;
  const waiting = requests.data ?? [];
  return (
    <Screen
      tabs={false}
      onRefresh={refresh}
      refreshing={refreshing}
      header={<HeaderPanel title="People" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
    >
      <Panel padded={false} style={{ padding: space.sm }}>
        <Field
          icon="search"
          placeholder="Search by name or username"
          value={text}
          onChangeText={setText}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          right={searching ? <CircleButton size={32} icon="close" label="Clear search" onPress={() => setText('')} /> : undefined}
        />
      </Panel>

      {searching ? (
        query.length < 2 ? (
          <Text muted center style={{ padding: space.xl }}>Type at least 2 letters.</Text>
        ) : (
          <PeopleList query={results} empty={{ icon: 'person-search', title: 'Nobody found', message: 'Check the spelling, or try their username.' }} />
        )
      ) : (
        <>
          {waiting.length > 0 && (
            <>
              <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 4 }}>
                {waiting.length === 1 ? '1 follow request' : `${waiting.length} follow requests`}
              </Text>
              {waiting.map((p) => <RequestRow key={p._id} person={p} />)}
            </>
          )}
          <View style={{ paddingVertical: space.xs }}>
            <Panel padded={false} style={{ padding: space.sm }}>
              <Segmented options={CONNECTIONS} value={tab} onChange={setTab} />
            </Panel>
          </View>
          <PeopleList query={connections} empty={MY_EMPTY[tab]} />
        </>
      )}
    </Screen>
  );
}
