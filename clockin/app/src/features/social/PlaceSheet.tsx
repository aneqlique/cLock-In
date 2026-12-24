import * as Location from 'expo-location';
import { useState } from 'react';
import { Linking } from 'react-native';
import { Button } from '@/components/buttons';
import { ErrorNote, Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { space } from '@/theme/tokens';
import { placeNames } from './places';

/** Type a place, or pick a name for where you are. */
export function PlaceSheet({ visible, value, onPick, onClose }: {
  visible: boolean; value: string | null; onPick: (place: string) => void; onClose: () => void;
}) {
  return visible ? <Picker value={value} onPick={onPick} onClose={onClose} /> : null;
}

function Picker({ value, onPick, onClose }: { value: string | null; onPick: (place: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value ?? '');
  const [names, setNames] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (place: string) => {
    onPick(place);
    onClose();
  };

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      setDenied(!granted);
      if (!granted) return setError('Location is off for cLock-In. You can still type a place.');
      const here = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const [address] = await Location.reverseGeocodeAsync(here.coords);
      const found = address ? placeNames(address) : [];
      setNames(found);
      if (!found.length) setError("Couldn't name this place. You can type it instead.");
    } catch {
      setError("Couldn't find where you are. You can type a place instead.");
    } finally {
      setBusy(false);
    }
  };

  const typed = text.trim();
  return (
    <Sheet visible onClose={onClose} title="Add a place" action={typed ? { label: 'Done', onPress: () => pick(typed) } : undefined}>
      <ErrorNote message={error} />
      <Panel style={{ gap: space.md }}>
        <Field icon="place" placeholder="Type a place" value={text} onChangeText={setText} maxLength={80} autoCapitalize="words" returnKeyType="done" onSubmitEditing={() => typed && pick(typed)} />
        {denied ? (
          <Button label="Open Settings" icon="settings" variant="secondary" onPress={() => Linking.openSettings()} />
        ) : (
          <Button label="Suggest from where I am" icon="my-location" variant="secondary" loading={busy} onPress={locate} />
        )}
        <Text variant="small" muted center>Your post only shows the name you choose. Your exact spot isn't saved.</Text>
      </Panel>
      {names.map((name) => <SheetOption key={name} icon="place" label={name} onPress={() => pick(name)} />)}
    </Sheet>
  );
}
