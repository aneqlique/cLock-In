import * as ImagePicker from 'expo-image-picker';
import { ScrollView, View } from 'react-native';
import { errorMessage } from '@/api';
import { CircleButton, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { FieldLabel } from '@/components/fields';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export type NewPhoto = { uri: string };

const MAX_PHOTOS = 10;
const SIZE = 104;

type Props = {
  /** Web URLs already on the entry */
  saved: string[];
  /** Picked just now, uploaded on save */
  added: NewPhoto[];
  onChange: (saved: string[], added: NewPhoto[]) => void;
  disabled?: boolean;
};

/** Row of photos to add to or remove from, up to 10. */
export function PhotoEditor({ saved, added, onChange, disabled }: Props) {
  const { c } = useTheme();
  const total = saved.length + added.length;

  const pick = async () => {
    const room = MAX_PHOTOS - total;
    if (room <= 0) return toast(`You can add up to ${MAX_PHOTOS} photos.`);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsMultipleSelection: true,
        selectionLimit: room,
        orderedSelection: true,
        quality: 1, // shrunk when uploading
      });
      if (result.canceled) return;
      const kept = result.assets.slice(0, room); // some Android pickers ignore the limit
      onChange(saved, [...added, ...kept.map(({ uri }) => ({ uri }))]);
      if (kept.length < result.assets.length) toast(`Only added ${kept.length}. The limit is ${MAX_PHOTOS} photos.`);
    } catch (e) {
      toast(`Couldn't add photos. ${errorMessage(e)}`);
    }
  };

  return (
    <View>
      <FieldLabel right={<Text variant="small" muted>{`${total}/${MAX_PHOTOS}`}</Text>}>Photos</FieldLabel>
      {total === 0 ? (
        <Tap
          haptic
          disabled={disabled}
          accessibilityLabel="Add photos"
          onPress={pick}
          style={{ alignItems: 'center', gap: 4, paddingVertical: 28, borderRadius: radius.md, backgroundColor: c.circle }}
        >
          <Icon name="add-photo-alternate" size={32} color={c.textMuted} />
          <Text variant="subtitle">Add photos</Text>
          <Text variant="small" muted>{`Capture the moment, up to ${MAX_PHOTOS} photos`}</Text>
        </Tap>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ marginHorizontal: -space.xl }}
          contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.xl }}
        >
          {total < MAX_PHOTOS && (
            <Tap
              haptic
              disabled={disabled}
              accessibilityLabel="Add photos"
              onPress={pick}
              style={{ width: SIZE, height: SIZE, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: c.circle }}
            >
              <Icon name="add-photo-alternate" color={c.textMuted} />
              <Text variant="label" muted>Add</Text>
            </Tap>
          )}
          {saved.map((uri, i) => (
            <Tile key={`${i}-${uri}`} uri={uri} disabled={disabled} onRemove={() => onChange(saved.filter((_, j) => j !== i), added)} />
          ))}
          {added.map((p, i) => (
            <Tile key={`new-${i}-${p.uri}`} uri={p.uri} isNew disabled={disabled} onRemove={() => onChange(saved, added.filter((_, j) => j !== i))} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function Tile({ uri, isNew, onRemove, disabled }: { uri: string; isNew?: boolean; onRemove: () => void; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <View>
      <Photo uri={uri} style={{ width: SIZE, height: SIZE, borderRadius: radius.md }} />
      {isNew && (
        <View style={{ position: 'absolute', left: 8, bottom: 8, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: c.sand }}>
          <Text variant="tiny" color={c.onSand}>New</Text>
        </View>
      )}
      <CircleButton
        icon="close" label="Remove photo" size={28} color="#000000A6" iconColor="#FFFFFF" disabled={disabled} onPress={onRemove}
        style={{ position: 'absolute', top: 6, right: 6 }}
      />
    </View>
  );
}
