import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { useCropper } from '@/components/photos/CropSheet';
import { moved, PhotoGrid, savedPhotos } from '@/components/photos/PhotoGrid';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { MAX_PHOTOS, pickPhotos, takePhoto, type NewPhoto } from '@/features/journal/pickPhotos';
import type { Task } from '@/lib/types';
import { usePatchTask, useRefreshTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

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
      patchTask(task._id, { images });
      toast(`Couldn't save your photos. ${errorMessage(e)}`);
    } finally {
      setBusy(false);
    }
  };
  const move = (from: number, to: number) => {
    const next = moved(images, from, to);
    patchTask(task._id, { images: next }); // so it stays where you dropped it
    void save(async () => next);
  };
  const add = async (get: () => Promise<NewPhoto[]>) => {
    if (busy) return;
    const picked = await get();
    const cropped = picked.length ? await crop(picked.map((p) => p.uri)) : null;
    if (cropped) await save(async () => [...images, ...(await api.uploadImages(cropped.map((uri) => ({ uri }))))]);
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
            <PhotoGrid photos={savedPhotos(images)} disabled={busy} onMove={move} onRemove={(i) => void save(async () => images.filter((_, j) => j !== i))} />
            {images.length > 1 && <Text variant="small" muted>Hold and drag to change the order</Text>}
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
