import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { cropRect, type Edit } from './crop';

/**
 * Gets a picked photo ready to upload: shrinks it to `maxSize` on its longest
 * side and saves a fresh JPEG, which leaves out hidden data such as where it was taken.
 */
export async function preparePhoto(uri: string, maxSize: number): Promise<File> {
  const context = ImageManipulator.manipulate(uri);
  let image = await context.renderAsync();
  if (Math.max(image.width, image.height) > maxSize) {
    context.resize(image.width >= image.height ? { width: maxSize } : { height: maxSize });
    image = await context.renderAsync();
  }
  return new File((await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })).uri);
}

const WORKING_SIZE = 2400;
export type WorkingPhoto = { uri: string; width: number; height: number };

/** An upright copy to crop from, small enough to move around smoothly. Also takes photos already uploaded. */
export async function openForCrop(uri: string): Promise<WorkingPhoto> {
  const local = /^https?:/.test(uri) ? (await File.downloadFileAsync(uri, new File(Paths.cache, `crop-${Date.now()}.jpg`))).uri : uri;
  const context = ImageManipulator.manipulate(local);
  let image = await context.renderAsync();
  if (Math.max(image.width, image.height) > WORKING_SIZE) {
    context.resize(image.width >= image.height ? { width: WORKING_SIZE } : { height: WORKING_SIZE });
    image = await context.renderAsync();
  }
  const { uri: copy, width, height } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  return { uri: copy, width, height };
}

export async function cropPhoto(photo: WorkingPhoto, edit: Edit): Promise<string> {
  const image = await ImageManipulator.manipulate(photo.uri).crop(cropRect(photo, edit)).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.92 })).uri;
}
