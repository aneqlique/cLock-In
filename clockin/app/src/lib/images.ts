/** A small square version of an uploaded photo. Photos from elsewhere stay as they are. */
export const thumbnail = (uri: string, size: number) =>
  uri.startsWith('https://res.cloudinary.com/') ? uri.replace('/image/upload/', `/image/upload/c_fill,w_${size},h_${size},q_auto/`) : uri;
