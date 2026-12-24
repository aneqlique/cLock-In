import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { CircleButton } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { useCropper } from '@/components/photos/CropSheet';
import { Photo } from '@/components/photos/Photo';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { MAX_PHOTOS, pickPhotos, takePhoto, type NewPhoto } from '@/features/journal/pickPhotos';
import type { Task } from '@/lib/types';
import { usePatchTask, useRefreshTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const SIZE = 92;

/** Photos for a task that's still going. They save right away and wait in its journal entry. */
export function TaskPhotosSheet({ task, visible, onClose }: { task: Task; visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const patchTask = usePatchTask();
  const refresh = useRefreshTasks();
  const [busy, setBusy] = useState(false);
  const [cropper, crop] = useCropper();
  const images = task.images ?? [];
  const room = MAX_PHOTOS - images.length;

  const save = async (next: () => Promise<string[]>) => {
    setBusy(true);
    try {
      patchTask(task._id, await api.updateTask(task._id, { images: await next() }));
      refresh().catch(() => {});
    } catch (e) {
      toast(`Couldn't save your photos. ${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const add = async (get: () => Promise<NewPhoto[]>) => {
    if (busy) return;
    const picked = await get();
    const cropped = picked.length ? await crop(picked.map((p) => p.uri)) : null;
    if (cropped) await save(async () => [...images, ...(await api.uploadImages(cropped.map((uri) => ({ uri }))))]);
  };
  const cropSaved = async (i: number) => {
    const cropped = await crop([images[i]]);
    if (!cropped || cropped[0] === images[i]) return;
    await save(async () => {
      const [url] = await api.uploadImages([{ uri: cropped[0] }]);
      return images.map((uri, j) => (j === i ? url : uri));
    });
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Photos" size="fit">
      <Panel style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{task.taskTitle}</Text>
          {busy ? <ActivityIndicator color={c.text} accessibilityLabel="Saving photos" /> : <Text variant="small" muted>{`${images.length}/${MAX_PHOTOS}`}</Text>}
        </View>
        {images.length ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.xl }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.xl }}>
              {images.map((uri, i) => (
                <View key={`${i}-${uri}`}>
                  <Tap haptic disabled={busy} accessibilityLabel={`Crop photo ${i + 1}`} onPress={() => void cropSaved(i)}>
                    <Photo uri={uri} style={{ width: SIZE, height: SIZE, borderRadius: radius.md }} />
                  </Tap>
                  <CircleButton
                    icon="close" label={`Remove photo ${i + 1}`} size={28} color="#000000A6" iconColor="#FFFFFF" disabled={busy}
                    onPress={() => save(async () => images.filter((_, j) => j !== i))}
                    style={{ position: 'absolute', top: 6, right: 6 }}
                  />
                </View>
              ))}
            </ScrollView>
            <Text variant="small" muted>Tap a photo to crop it</Text>
          </>
        ) : (
          <Text variant="small" muted>{"Add them while you're at it. They'll be waiting in your Journal when you finish."}</Text>
        )}
      </Panel>
      {room > 0 && (
        <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: space.xs, opacity: busy ? 0.5 : 1 }}>
          <SheetOption icon="photo-camera" label="Take a photo" onPress={() => add(takePhoto)} />
          <SheetOption icon="photo-library" label="Choose from library" onPress={() => add(() => pickPhotos(room))} />
        </View>
      )}
      {cropper}
    </Sheet>
  );
}
