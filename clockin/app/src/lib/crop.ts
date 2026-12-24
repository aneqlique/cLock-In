export type Edit = {
  /** null keeps the photo's own shape */
  ratio: number | null;
  /** 1 shows as much of the photo as fits the shape */
  zoom: number;
  /** How far the photo was dragged, in frame widths and heights */
  x: number;
  y: number;
};
type Size = { width: number; height: number };

export const UNTOUCHED: Edit = { ratio: null, zoom: 1, x: 0, y: 0 };
export const isUntouched = (e: Edit) => e.ratio === null && e.zoom <= 1.001;

/** The largest box of this shape that fits. */
export function fitInside(box: Size, ratio: number): Size {
  const width = Math.min(box.width, box.height * ratio);
  return { width, height: width / ratio };
}

/** How far a photo can be dragged before its edge shows, in frame widths and heights. */
export function dragLimit(photo: Size, ratio: number, zoom: number): { x: number; y: number } {
  const shown = fitInside(photo, ratio);
  return { x: (photo.width * zoom / shown.width - 1) / 2, y: (photo.height * zoom / shown.height - 1) / 2 };
}

/** The part of the photo inside the frame, in whole pixels. */
export function cropRect(photo: Size, { ratio, zoom, x, y }: Edit) {
  const full = fitInside(photo, ratio ?? photo.width / photo.height);
  const width = Math.max(1, Math.min(photo.width, Math.round(full.width / zoom)));
  const height = Math.max(1, Math.min(photo.height, Math.round(full.height / zoom)));
  const within = (value: number, max: number) => Math.round(Math.min(max, Math.max(0, value)));
  return {
    width,
    height,
    originX: within((photo.width - width) / 2 - x * width, photo.width - width),
    originY: within((photo.height - height) / 2 - y * height, photo.height - height),
  };
}
