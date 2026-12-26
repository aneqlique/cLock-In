import { View } from 'react-native';
import { Icon } from '@/components/buttons';
import { FieldLabel } from '@/components/fields';
import { useCropper } from '@/components/photos/CropSheet';
import { moved, PhotoGrid, type GridPhoto } from '@/components/photos/PhotoGrid';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { MAX_PHOTOS, pickPhotos } from './pickPhotos';

let nextId = 1;

type Props = { photos: GridPhoto[]; onChange: (photos: GridPhoto[]) => void; disabled?: boolean };

/** Up to 10 photos to add, remove and put in order. New ones can be cropped until they're saved. */
export function PhotoEditor({ photos, onChange, disabled }: Props) {
  const { c } = useTheme();
  const [cropper, crop] = useCropper();
  const total = photos.length;

  const pick = async () => {
    const picked = await pickPhotos(MAX_PHOTOS - total);
    const cropped = picked.length ? await crop(picked.map((p) => p.uri)) : null;
    if (cropped) onChange([...photos, ...cropped.map((uri) => ({ id: `new-${nextId++}`, uri, isNew: true }))]);
  };
  const cropNew = async (i: number) => {
    const cropped = await crop([photos[i].uri]);
    if (cropped) onChange(photos.map((p, j) => (j === i ? { ...p, uri: cropped[0] } : p)));
  };

  const hints = [total > 1 && 'Hold and drag to change the order.', photos.some((p) => p.isNew) && 'Tap a new photo to crop it before you save.'].filter(Boolean);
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
        <PhotoGrid
          photos={photos}
          disabled={disabled}
          onMove={(from, to) => onChange(moved(photos, from, to))}
          onCrop={(i) => void cropNew(i)}
          onRemove={(i) => onChange(photos.filter((_, j) => j !== i))}
          onAdd={total < MAX_PHOTOS ? () => void pick() : undefined}
        />
      )}
      {hints.length > 0 && <Text variant="small" muted style={{ paddingTop: space.sm }}>{hints.join(' ')}</Text>}
      {cropper}
    </View>
  );
}
