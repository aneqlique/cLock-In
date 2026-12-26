import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library/legacy';
import { Linking, PixelRatio, Platform, type ViewInstance } from 'react-native';
import Share, { Social } from 'react-native-share';
import { captureRef } from 'react-native-view-shot';
import type { RefObject } from 'react';
import { STORY, type Backdrop } from './base';

/** Free from developers.facebook.com. Without it, Instagram is still in the phone's own share list. */
const META_APP_ID = process.env.EXPO_PUBLIC_META_APP_ID;

/** Turns the card into a picture file. Stickers keep their see-through background. */
export function makePicture(card: RefObject<ViewInstance | null>, sticker: boolean): Promise<string> {
  // iPhones count in points, Android in pixels
  const scale = Platform.OS === 'ios' ? PixelRatio.get() : 1;
  return captureRef(card, {
    result: 'tmpfile',
    fileName: 'clock-in',
    ...(sticker ? { format: 'png' as const } : { format: 'jpg' as const, quality: 0.95, width: (STORY.width * 3) / scale, height: (STORY.height * 3) / scale }),
  });
}

/** The phone's own list of apps. */
export const shareAnywhere = (uri: string, sticker: boolean) =>
  Share.open({ url: uri, type: sticker ? 'image/png' : 'image/jpeg', failOnCancel: false });

/** Whether Instagram's story screen can be opened directly. On Android the share list already offers it. */
export const canOpenStories = async () =>
  Platform.OS === 'ios' && !!META_APP_ID && (await Linking.canOpenURL('instagram-stories://share').catch(() => false));

export const openStories = (uri: string, sticker: boolean, { fill }: Backdrop) =>
  Share.shareSingle({
    social: Social.InstagramStories,
    appId: META_APP_ID ?? '',
    ...(sticker ? { stickerImage: uri } : { backgroundImage: uri }),
    // Behind a sticker, and around a story on a taller screen. The library's own default is purple.
    backgroundTopColor: fill,
    backgroundBottomColor: fill,
  });

/** Adds the picture to the phone's photos. False when that isn't allowed. */
export async function savePicture(uri: string): Promise<boolean> {
  const { granted } = await requestPermissionsAsync(true); // only to add, never to look
  if (granted) await saveToLibraryAsync(uri);
  return granted;
}
