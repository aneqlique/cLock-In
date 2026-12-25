import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { CircleButton, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { FieldLabel } from '@/components/fields';
import { useCropper } from '@/components/photos/CropSheet';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { MAX_PHOTOS, pickPhotos, type NewPhoto } from './pickPhotos';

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
export function PhotoEditor({ saved, added, onChange, disabled: locked }: Props) {
  const { c } = useTheme();
  const [cropper, crop] = useCropper();
  const [busy, setBusy] = useState(false);
  const disabled = locked || busy;
  const total = saved.length + added.length;

  const pick = async () => {
    const picked = await pickPhotos(MAX_PHOTOS - total);
    const cropped = picked.length ? await crop(picked.map((p) => p.uri)) : null;
    if (cropped) onChange(saved, [...added, ...cropped.map((uri) => ({ uri }))]);
  };
  const cropAdded = async (i: number) => {
    const cropped = await crop([added[i].uri]);
    if (cropped) onChange(saved, added.map((p, j) => (j === i ? { uri: cropped[0] } : p)));
  };
  // Uploads right away, so the photo keeps its place in the row
  const cropSaved = async (i: number) => {
    const cropped = await crop([saved[i]]);
    if (!cropped || cropped[0] === saved[i]) return;
    setBusy(true);
    try {
      const [url] = await api.uploadImages([{ uri: cropped[0] }]);
      onChange(saved.map((uri, j) => (j === i ? url : uri)), added);
    } catch (e) {
      toast(`Couldn't save the cropped photo. ${errorMessage(e)}`);
    } finally {
      setBusy(false);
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
            <Tile key={`${i}-${uri}`} uri={uri} disabled={disabled} onCrop={() => void cropSaved(i)} onRemove={() => onChange(saved.filter((_, j) => j !== i), added)} />
          ))}
          {added.map((p, i) => (
            <Tile key={`new-${i}-${p.uri}`} uri={p.uri} isNew disabled={disabled} onCrop={() => void cropAdded(i)} onRemove={() => onChange(saved, added.filter((_, j) => j !== i))} />
          ))}
        </ScrollView>
      )}
      {total > 0 && <Text variant="small" muted style={{ paddingTop: space.sm }}>{busy ? 'Saving the cropped photo…' : 'Tap a photo to crop it'}</Text>}
      {cropper}
    </View>
  );
}

function Tile({ uri, isNew, onCrop, onRemove, disabled }: { uri: string; isNew?: boolean; onCrop: () => void; onRemove: () => void; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <View>
      <Tap haptic disabled={disabled} accessibilityLabel="Crop photo" onPress={onCrop}>
        <Photo uri={uri} style={{ width: SIZE, height: SIZE, borderRadius: radius.md }} />
      </Tap>
      {isNew && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 8, bottom: 8, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: c.sand }}>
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
