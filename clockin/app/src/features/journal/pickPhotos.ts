import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';
import { errorMessage } from '@/api';
import { confirm, toast } from '@/components/feedback';

export type NewPhoto = { uri: string };

export const MAX_PHOTOS = 10;

/** Opens the photo library for up to `room` more photos. */
export async function pickPhotos(room: number): Promise<NewPhoto[]> {
  if (room <= 0) {
    toast(`You can add up to ${MAX_PHOTOS} photos.`);
    return [];
  }
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsMultipleSelection: true,
      selectionLimit: room,
      orderedSelection: true,
      quality: 1, // shrunk when uploading
    });
    if (result.canceled) return [];
    const kept = result.assets.slice(0, room); // some Android pickers ignore the limit
    if (kept.length < result.assets.length) toast(`Only added ${kept.length}. The limit is ${MAX_PHOTOS} photos.`);
    return kept.map(({ uri }) => ({ uri }));
  } catch (e) {
    toast(`Couldn't add photos. ${errorMessage(e)}`);
    return [];
  }
}

export async function takePhoto(): Promise<NewPhoto[]> {
  try {
    const { granted, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      if (!canAskAgain && (await confirm({ title: 'Camera is off', message: 'Turn on the camera for cLock-In in Settings to take photos here.', confirmLabel: 'Open Settings' }))) {
        await Linking.openSettings();
      }
      return [];
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 });
    return result.canceled ? [] : result.assets.map(({ uri }) => ({ uri }));
  } catch (e) {
    toast(`Couldn't open the camera. ${errorMessage(e)}`);
    return [];
  }
}
