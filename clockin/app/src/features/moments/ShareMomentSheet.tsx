import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, CircleButton, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { ErrorNote, Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { useCropper } from '@/components/photos/CropSheet';
import { Photo, WholePhoto } from '@/components/photos/Photo';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { MAX_PHOTOS, pickPhotos, takePhoto, type NewPhoto } from '@/features/journal/pickPhotos';
import { dateKey } from '@/lib/dates';
import type { Task } from '@/lib/types';
import { usePatchTask } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Sends friends a photo of the task you're doing. New photos also go to the task's Journal entry. */
export function ShareMomentSheet({ task, visible, onClose }: { task: Task; visible: boolean; onClose: () => void }) {
  return visible ? <Share task={task} onClose={onClose} /> : null;
}

function Share({ task, onClose }: { task: Task; onClose: () => void }) {
  const { c } = useTheme();
  const queries = useQueryClient();
  const patchTask = usePatchTask();
  const saved = task.images ?? [];
  const [photo, setPhoto] = useState<{ uri: string; isNew: boolean } | null>(saved.length ? { uri: saved[saved.length - 1], isNew: false } : null);
  const [cropper, crop] = useCropper();
  const [side, setSide] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async (get: () => Promise<NewPhoto[]>) => {
    const [picked] = await get();
    const cropped = picked && (await crop([picked.uri]));
    if (cropped) setPhoto({ uri: cropped[0], isNew: true });
  };
  const cropAgain = async () => {
    const cropped = photo && (await crop([photo.uri]));
    if (cropped && cropped[0] !== photo.uri) setPhoto({ uri: cropped[0], isNew: true });
  };

  const send = async () => {
    if (!photo || busy) return;
    setBusy(true);
    setError(null);
    try {
      let image = photo.uri;
      if (photo.isNew) {
        [image] = await api.uploadImages([photo]);
        setPhoto({ uri: image, isNew: false }); // trying again won't upload it twice
        if (saved.length < MAX_PHOTOS) patchTask(task._id, await api.updateTask(task._id, { images: [...saved, image] }));
      }
      await api.shareMoment({ taskId: task._id, image, note: note.trim(), date: dateKey(new Date()) });
      queries.invalidateQueries({ queryKey: ['moments'] });
      toast('Sent to your friends');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible
      onClose={() => !busy && onClose()}
      title="Share a moment"
      footer={<Button label="Send to friends" icon="send" loading={busy} disabled={!photo} onPress={send} />}
    >
      <ErrorNote message={error} />
      <Panel style={{ gap: space.md }}>
        <View
          onLayout={(e) => setSide(e.nativeEvent.layout.width)}
          style={{ width: '100%', aspectRatio: 1, borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: space.sm, backgroundColor: c.circle }}
        >
          {photo ? (
            <>
              <WholePhoto uri={photo.uri} width={side} height={side} />
              <CircleButton icon="crop" label="Crop" disabled={busy} onPress={() => void cropAgain()} style={{ position: 'absolute', right: space.md, bottom: space.md }} />
            </>
          ) : (
            <>
              <Icon name="photo-camera" size={36} color={c.textMuted} />
              <Text muted>What does it look like right now?</Text>
            </>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <CircleButton icon="photo-camera" label="Take a photo" color={c.sand} iconColor={c.onSand} disabled={busy} onPress={() => choose(takePhoto)} />
          <CircleButton icon="photo-library" label="Choose from library" disabled={busy} onPress={() => choose(() => pickPhotos(1))} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {saved.map((uri, i) => (
              <Tap key={`${i}-${uri}`} haptic accessibilityLabel={`Use photo ${i + 1} from this task`} accessibilityState={{ selected: photo?.uri === uri }} disabled={busy} onPress={() => setPhoto({ uri, isNew: false })}>
                <Photo uri={uri} style={{ width: 48, height: 48, borderRadius: radius.sm, borderWidth: 2, borderColor: photo?.uri === uri ? c.accent : 'transparent' }} />
              </Tap>
            ))}
          </ScrollView>
        </View>
        <Field label={task.taskTitle} placeholder="Say something short" value={note} onChangeText={setNote} maxLength={80} autoCapitalize="sentences" returnKeyType="done" />
        <Text variant="small" muted center>Only friends can see it, for 7 days.</Text>
      </Panel>
      {cropper}
    </Sheet>
  );
}
