import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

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
