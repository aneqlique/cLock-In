import { useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { CategoryPicker } from '@/components/CategoryPicker';
import { ErrorNote, Field, FieldLabel, TimeField } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { type GridPhoto } from '@/components/photos/PhotoGrid';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { toast } from '@/components/feedback';
import { addDays, dateKey, formatDay, formatDuration, isSameDay, startOfDay, toHHmm } from '@/lib/dates';
import { rangeOn } from '@/lib/tasks';
import { useCategories, useRefreshTasks } from '@/state/data';
import { space } from '@/theme/tokens';
import { PhotoEditor } from './PhotoEditor';

/** The hour that just ended, or the same hour on an earlier day. Just after midnight there's none, so then it's 9 AM. */
const lastHour = (day: Date) => {
  const now = new Date();
  if (now.getHours() < 1 && !isSameDay(day, now)) return { start: 540, end: 600 };
  const end = Math.max(1, Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) * 15);
  return { start: Math.max(0, end - 60), end };
};

/** Adds something you already finished to the Journal, today or on an earlier day. */
export function LogTaskSheet({ day, onClose }: { day: Date; onClose: () => void }) {
  const { categories } = useCategories();
  const refresh = useRefreshTasks();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0].key);
  const [start, setStart] = useState(() => lastHour(day).start);
  const [end, setEnd] = useState(() => lastHour(day).end);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<GridPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const range = rangeOn(day, start, end);

  /** Wraps a setter so changing anything clears the last error. */
  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setError(null);
  };

  const save = async () => {
    if (!title.trim()) return setError('Please enter a title.');
    if (range.end > new Date()) return setError("That time isn't over yet. Pick one that is, or add it on the Clock.");
    setSaving(true);
    setError(null);
    try {
      let images = photos.map((p) => p.uri);
      const added = photos.filter((p) => p.isNew);
      if (added.length) {
        images = await api.uploadImages(added);
        setPhotos(photos.map((p, i) => ({ id: p.id, uri: images[i] }))); // trying again won't upload them twice
      }
      // Something that ran past midnight still goes with the day it started
      const lastMinute = new Date(addDays(startOfDay(day), 1).getTime() - 60_000);
      await api.createTask({
        taskTitle: title.trim(),
        category,
        timeRange: `${toHHmm(start)}-${toHHmm(end)}`,
        description: notes.trim(),
        date: dateKey(day),
        status: 'completed',
        completedAt: (range.end > lastMinute ? lastMinute : range.end).toISOString(),
        images,
      });
      await refresh().catch(() => {});
      onClose();
      toast('Added to your Journal');
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible
      title="Log a finished task"
      onClose={() => !saving && onClose()}
      footer={
        <View style={{ gap: space.sm }}>
          <ErrorNote message={error} />
          <Button label="Add to Journal" icon="check" loading={saving} onPress={() => void save()} />
        </View>
      }
    >
      <Panel style={{ gap: space.lg }}>
        <Field label="Title" placeholder="What did you do?" value={title} onChangeText={edit(setTitle)} autoFocus autoCapitalize="sentences" returnKeyType="done" />
        <View>
          <FieldLabel>Category</FieldLabel>
          <CategoryPicker selected={category} onSelect={edit(setCategory)} />
        </View>
      </Panel>
      <Panel>
        <FieldLabel right={<Text variant="label" muted>{formatDuration(range.duration)}{!isSameDay(range.start, range.end) && ' · past midnight'}</Text>}>
          {formatDay(day)}
        </FieldLabel>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <TimeField label="Started" icon="play-circle-outline" value={start} onChange={edit(setStart)} />
          <TimeField label="Ended" icon="stop-circle" value={end} onChange={edit(setEnd)} />
        </View>
      </Panel>
      <Panel>
        <Field label="Notes" placeholder="Optional" value={notes} onChangeText={edit(setNotes)} multiline autoCapitalize="sentences" />
      </Panel>
      <Panel>
        <PhotoEditor photos={photos} onChange={edit(setPhotos)} disabled={saving} />
      </Panel>
    </Sheet>
  );
}
