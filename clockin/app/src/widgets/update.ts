import { Directory, File } from 'expo-file-system';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { widgetsDirectory } from 'expo-widgets';
import { Platform } from 'react-native';
import { PICTURES } from '@/features/character/pictures';
import type { Outfit } from '@/lib/character';
import { formatClock, formatDay } from '@/lib/dates';
import { thumbnail } from '@/lib/images';
import type { ClockTask } from '@/lib/tasks';
import type { Category, CharacterKind, MomentPerson } from '@/lib/types';
import CharacterWidget from './CharacterWidget';
import ClockWidget from './ClockWidget';
import { characterTimeline, clockTimeline, digitalTimeline, friendLooks, inOrder, latestMoment, shortLabel, NO_CHARACTER, NO_CLOCK, NO_DIGITAL, NO_MOMENT, NO_TODO, todoTimeline, type Buddy, type ClockFaces, type Entry } from './data';
import DigitalWidget from './DigitalWidget';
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

/** Android's own version of this widget also keeps the whole timeline. */
export const updateDigital = (tasks: ClockTask[], use24h: boolean) => DigitalWidget.updateTimeline(digitalTimeline(tasks, new Date(), use24h));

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

const LOOKS = 'look-2-'; // go up a number when the pictures change
const LOOK_WIDTH = 420;
const FRIEND_WIDTH = 260; // up to 9 fit on one widget

async function lookFile(kind: CharacterKind, outfit: Outfit, width = LOOK_WIDTH) {
  const file = new File(widgetsDirectory, `${LOOKS}${kind}-${outfit}-${width}.png`);
  if (!file.exists) {
    const picture = await Image.loadAsync(PICTURES[kind][outfit].still);
    const image = await ImageManipulator.manipulate(picture).resize({ width }).renderAsync();
    const small = new File((await image.saveAsync({ format: SaveFormat.PNG })).uri);
    if (!file.exists) await small.copy(file);
    small.delete();
  }
  return file;
}

let characterTurn = 0;

type Friends = { people: MomentPerson[]; me: string; when: string };
const NO_FRIENDS: Friends = { people: [], me: '', when: '' };

export async function updateCharacter(tasks: ClockTask[], byKey: (key: string) => Category, kind: CharacterKind = 'boy', friends: Friends = NO_FRIENDS) {
  const mine = ++characterTurn;
  const entries = characterTimeline(tasks, new Date(), byKey, kind);
  const outfits = [...new Set((Platform.OS === 'ios' ? entries : entries.slice(0, 1)).map((e) => e.props.outfit))];
  const files = new Map<Outfit, File>();
  for (const outfit of outfits) files.set(outfit, await lookFile(kind, outfit));
  const others: { buddy: Buddy; file: File }[] = [];
  for (const { id, name, look } of friendLooks(friends.people, friends.me)) {
    const file = await lookFile(look.kind, look.outfit, FRIEND_WIDTH);
    others.push({ file, buddy: { name, label: shortLabel(look.label), image: file.uri, link: `clockin:///user/${id}` } });
  }
  if (mine !== characterTurn) return; // signed out or replaced while loading
  show(CharacterWidget, entries.map(({ date, props }) => {
    const you: Buddy = { name: '', label: shortLabel(props.label), image: files.get(props.outfit)?.uri ?? '', link: 'clockin:///' };
    return { date, props: { people: inOrder(you, others.map((o) => o.buddy)), page: 0, when: friends.when } };
  }));
  keepOnly('look-', [...files.values(), ...others.map((o) => o.file)].map((f) => f.name));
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
  characterTurn += 1;
  shownMoment = null;
  try {
    TodoWidget.updateSnapshot(NO_TODO);
    ClockWidget.updateSnapshot(NO_CLOCK);
    DigitalWidget.updateTimeline([{ date: new Date(), props: NO_DIGITAL }]);
    MomentWidget.updateSnapshot(NO_MOMENT);
    CharacterWidget.updateSnapshot(NO_CHARACTER);
    keepOnly('', []);
  } catch (e) {
    if (__DEV__) console.warn('Clearing widgets failed', e);
  }
}
