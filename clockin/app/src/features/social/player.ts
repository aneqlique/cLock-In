import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';
import { useSyncExternalStore } from 'react';
import { makeMutable } from 'react-native-reanimated';
import { toast } from '@/components/feedback';
import type { Song } from '@/lib/types';

/** One player for the whole app, so two songs never play at once. */
let player: AudioPlayer | null = null;
let loaded: string | null = null;
/** What's on now. `id` is the pill's: two posts can share a song. */
let current: { id: string; song: Song; loop: boolean; auto: boolean; ready: boolean } | null = null;
const listeners = new Set<() => void>();

/** Seconds into the preview, for the playhead. */
export const songPosition = makeMutable(0);

const emit = () => listeners.forEach((l) => l());
const setCurrent = (next: typeof current) => {
  current = next;
  emit();
};

/** Muted posts don't play by themselves. Saved on this device. */
const MUTE_KEY = 'songs_muted';
let muted = false;
/** Settles once the saved choice is known, so nothing plays before it. */
export const muteReady = AsyncStorage.getItem(MUTE_KEY).then(
  (saved) => {
    muted = saved === '1';
    emit();
  },
  () => {}
);
export const isMuted = () => muted;
export function setMuted(next: boolean) {
  if (muted === next) return;
  muted = next;
  if (muted) stopSong();
  emit();
  AsyncStorage.setItem(MUTE_KEY, next ? '1' : '0').catch(() => {});
}

const failed = () => {
  loaded = null;
  const auto = current?.auto;
  stopSong();
  if (!auto) toast("Couldn't play this song.");
};

const onStatus = (status: AudioStatus) => {
  if (!current) return;
  if (status.error) return failed();
  if (!current.ready) return; // still moving to the start of the part
  songPosition.value = status.currentTime;
  const { start, length } = current.song;
  if (!status.didJustFinish && status.currentTime < start + length) return;
  if (current.loop) void begin(current);
  else stopSong();
};

/** Plays the part from its start. */
async function begin(turn: NonNullable<typeof current>) {
  turn.ready = false;
  const { preview, start } = turn.song;
  try {
    if (!player) {
      player = createAudioPlayer(null, { updateInterval: 100 });
      player.addListener('playbackStatusUpdate', onStatus);
    }
    if (loaded !== preview) {
      player.replace(preview);
      loaded = preview;
    }
    await player.seekTo(start, 50, 50);
    if (current !== turn) return; // stopped or switched meanwhile
    songPosition.value = start;
    turn.ready = true;
    player.play();
  } catch {
    if (current === turn) failed();
  }
}

/** With an id, only stops that pill's song. */
export function stopSong(id?: string) {
  if (!current || (id && current.id !== id)) return;
  player?.pause();
  setCurrent(null);
}

/** Plays the song's chosen part, once or over and over. `auto` is for songs nobody tapped. */
export async function playSong(id: string, song: Song, { loop = false, auto = false } = {}) {
  player?.pause();
  const turn = { id, song, loop, auto, ready: false };
  setCurrent(turn);
  // Tapping play is a clear choice, so only then it plays with the silent switch on
  await setAudioModeAsync({ playsInSilentMode: !auto, interruptionMode: 'doNotMix' }).catch(() => {});
  if (current === turn) await begin(turn);
}

export const toggleSong = (id: string, song: Song, loop?: boolean) =>
  current?.id === id ? stopSong() : void playSong(id, song, { loop });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useIsPlaying = (id: string) => useSyncExternalStore(subscribe, () => current?.id === id);
export const useMuted = () => useSyncExternalStore(subscribe, isMuted);
