import { Directory, File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { widgetsDirectory } from 'expo-widgets';
import { Platform } from 'react-native';
import { formatClock, formatDay } from '@/lib/dates';
import { thumbnail } from '@/lib/images';
import type { ClockTask } from '@/lib/tasks';
import type { MomentPerson } from '@/lib/types';
import ClockWidget from './ClockWidget';
import { clockTimeline, latestMoment, NO_CLOCK, NO_MOMENT, NO_TODO, todoTimeline, type ClockFaces, type Entry } from './data';
import MomentWidget from './MomentWidget';
import TodoWidget from './TodoWidget';

// Android shows one state at a time; iOS gets the whole day ahead
const show = <T extends object>(widget: { updateTimeline: (e: Entry<T>[]) => void; updateSnapshot: (p: T) => void }, entries: Entry<T>[]) =>
  Platform.OS === 'ios' ? widget.updateTimeline(entries) : widget.updateSnapshot(entries[0].props);

const PHOTO_SIZE = 700; // widgets have little memory

/** Deletes this widget's older pictures. File names change each time, because widgets cache by name. */
function keepOnly(prefix: string, names: string[]) {
  for (const item of new Directory(widgetsDirectory).list()) {
    if (item instanceof File && item.name.startsWith(prefix) && !names.includes(item.name)) item.delete();
  }
}

export const updateTodo = (tasks: ClockTask[], use24h: boolean) => show(TodoWidget, todoTimeline(tasks, new Date(), use24h));

/** Takes PNGs of the clock faces: with today's tasks, and without any for after midnight. */
export function updateClock(today: ClockFaces, empty: ClockFaces) {
  const names: string[] = [];
  const save = (name: string, base64: string) => {
    if (!base64) return '';
    const file = new File(widgetsDirectory, name);
    file.create({ overwrite: true });
    file.write(base64, { encoding: 'base64' });
    names.push(name);
    return file.uri;
  };
  const stamp = Date.now();
  const saveAll = (label: string, faces: ClockFaces) => ({
    face: save(`face-${stamp}-${label}.png`, faces.face),
    tinted: save(`face-${stamp}-${label}-tinted.png`, faces.tinted),
  });
  show(ClockWidget, clockTimeline(saveAll('today', today), saveAll('empty', empty), new Date()));
  keepOnly('face-', names);
}

let shownMoment: string | null = null;
let turn = 0;

export async function updateMoment(people: MomentPerson[], me: string, use24h: boolean) {
  const latest = latestMoment(people, me);
  const id = latest?.moment._id ?? '';
  if (id === shownMoment) return;
  const mine = ++turn;
  if (!latest) {
    MomentWidget.updateSnapshot(NO_MOMENT);
    keepOnly('moment-', []);
    shownMoment = id;
    return;
  }
  const { moment, user } = latest;
  const name = `moment-${id}.jpg`;
  const file = new File(widgetsDirectory, name);
  if (!file.exists) {
    const image = await ImageManipulator.manipulate(thumbnail(moment.image, PHOTO_SIZE)).resize({ width: PHOTO_SIZE }).renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    if (mine !== turn) return; // signed out or replaced while loading
    const small = new File(saved.uri);
    await small.copy(file);
    small.delete();
  }
  const at = new Date(moment.createdAt);
  MomentWidget.updateSnapshot({
    id, image: file.uri, name: user.firstName || user.username, note: moment.note ?? '', task: moment.taskTitle,
    when: `${formatDay(at).slice(0, 3)} ${formatClock(at, use24h)}`,
  });
  keepOnly('moment-', [name]);
  shownMoment = id;
}

/** Nothing personal stays on the home screen after logging out. */
export function clearWidgets() {
  turn += 1;
  shownMoment = null;
  try {
    TodoWidget.updateSnapshot(NO_TODO);
    ClockWidget.updateSnapshot(NO_CLOCK);
    MomentWidget.updateSnapshot(NO_MOMENT);
    keepOnly('', []);
  } catch (e) {
    if (__DEV__) console.warn('Clearing widgets failed', e);
  }
}
