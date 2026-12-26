import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, CircleButton, Icon } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { formatClock, formatDuration } from '@/lib/dates';
import type { ClockTask } from '@/lib/tasks';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { tintOn, radius, space } from '@/theme/tokens';
import { useShareMoment } from '@/features/moments/ShareMomentSheet';
import { TaskPhotosSheet } from './TaskPhotosSheet';

const BUTTON = 46;

export const minutesLeft = (t: ClockTask, now: Date) => Math.max(0, Math.ceil((t.end.getTime() - now.getTime()) / 60000));

/** The solid card: what's happening right now, or what comes next. */
export function NowCard({ current, next, now, onDone, onPhotos }: {
  current: ClockTask | null;
  next: ClockTask | null;
  now: Date;
  onDone: (task: ClockTask) => void;
  /** The photos sheet opened or closed */
  onPhotos: (open: boolean) => void;
}) {
  const { c, dark } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const shown = current ?? next;
  const category = shown && byKey(shown.category);
  // The card is dark in light mode and the other way around
  const circle = category ? tintOn(!dark, category.color) : { fill: c.sand, on: c.onSand };
  const elapsed = current ? Math.min(1, (now.getTime() - current.start.getTime()) / (current.duration * 60000)) : 0;

  return (
    <Panel tone="accent" grain padded={false} style={{ gap: space.md, padding: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
            backgroundColor: circle.fill,
          }}
        >
          <Icon name={category ? categoryIcon(category.icon) : 'wb-sunny'} size={20} color={circle.on} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="small" color={c.onAccentMuted}>{current ? 'Right now' : 'Free time'}</Text>
          <Text variant="subtitle" color={c.onAccent} numberOfLines={1}>
            {current ? current.title : next ? next.title : 'Nothing else today'}
          </Text>
        </View>
        {shown && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="subtitle" color={c.onAccent}>
              {current
                ? formatDuration(minutesLeft(current, now))
                : formatDuration(Math.ceil((shown.start.getTime() - now.getTime()) / 60000))}
            </Text>
            <Text variant="small" color={c.onAccentMuted}>
              {current ? 'left' : `until ${formatClock(shown.start, use24h)}`}
            </Text>
          </View>
        )}
      </View>
      {current && (
        <>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(elapsed * 100) }}
            style={{ height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: `${c.onAccent}26` }}
          >
            <View style={{ width: `${elapsed * 100}%`, height: '100%', borderRadius: 3, backgroundColor: circle.fill }} />
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Mark done" icon="check" variant="secondary" onPress={() => onDone(current)} style={{ flex: 1, minHeight: BUTTON }} />
            <PhotosButton key={current.id} task={current} onOpen={onPhotos} />
            <MomentButton key={`moment-${current.id}`} task={current} onOpen={onPhotos} />
          </View>
        </>
      )}
    </Panel>
  );
}

/** A sheet's open state, also told to the page. The task can end while it's open. */
function useOpen(onOpen: (open: boolean) => void) {
  const [open, setShown] = useState(false);
  useEffect(() => () => onOpen(false), [onOpen]);
  const setOpen = (next: boolean) => {
    setShown(next);
    onOpen(next);
  };
  return [open, setOpen] as const;
}

/** Shows friends what you're doing right now. */
function MomentButton({ task, onOpen }: { task: ClockTask; onOpen: (open: boolean) => void }) {
  const { c } = useTheme();
  const share = useShareMoment(task.raw, onOpen);
  return (
    <>
      <CircleButton size={BUTTON} icon="send" label="Share a moment with friends" color={`${c.onAccent}26`} iconColor={c.onAccent} onPress={share.start} />
      {share.sheet}
    </>
  );
}

/** Adds photos while the task is still going. Shows the latest one once there are some. */
function PhotosButton({ task, onOpen }: { task: ClockTask; onOpen: (open: boolean) => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useOpen(onOpen);
  const images = task.raw.images ?? [];
  return (
    <>
      <Tap
        haptic
        scaleTo={0.9}
        accessibilityLabel={images.length ? `Photos, ${images.length} added` : 'Add photos'}
        onPress={() => setOpen(true)}
        style={{ width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sand }}
      >
        {images.length ? (
          <Photo uri={images[images.length - 1]} style={{ width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2 }} />
        ) : (
          <Icon name="add-a-photo" size={22} color={c.onSand} />
        )}
        {images.length > 0 && (
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: c.sand }}>
            <Text variant="tiny" color={c.onSand}>{images.length}</Text>
          </View>
        )}
      </Tap>
      <TaskPhotosSheet task={task.raw} visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
