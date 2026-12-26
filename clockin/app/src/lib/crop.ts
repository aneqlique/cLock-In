export type Edit = {
  /** null keeps the photo's own shape */
  ratio: number | null;
  /** 1 shows as much of the photo as fits the shape */
  zoom: number;
  /** How far the photo was dragged, in frame widths and heights */
  x: number;
  y: number;
  /** Mirrored left to right, before it's turned */
  flip: boolean;
  /** Quarter turns to the right, 0 to 3 */
  turns: number;
  /** Degrees to the right on top of that, up to MAX_TILT either way */
  tilt: number;
};
type Size = { width: number; height: number };

export const MAX_TILT = 45;
export const UNTOUCHED: Edit = { ratio: null, zoom: 1, x: 0, y: 0, flip: false, turns: 0, tilt: 0 };
export const isUntouched = (e: Edit) => e.ratio === null && e.zoom <= 1.001 && !e.flip && !e.turns && !e.tilt;

/** The largest box of this shape that fits. */
export function fitInside(box: Size, ratio: number): Size {
  const width = Math.min(box.width, box.height * ratio);
  return { width, height: width / ratio };
}

const trig = (tilt: number) => {
  const a = (tilt * Math.PI) / 180;
  return { cos: Math.cos(a), sin: Math.sin(a) };
};

/** The photo after its quarter turns. */
const turned = ({ width, height }: Size, turns: number): Size => (turns % 2 ? { width: height, height: width } : { width, height });

export const ratioOf = (photo: Size, edit: Edit) => {
  const { width, height } = turned(photo, edit.turns);
  return edit.ratio ?? width / height;
};

/** The largest frame, in photo pixels, that stays inside the photo when it's tilted. */
export function largestFrame(photo: Size, edit: Edit): Size {
  const { width, height } = turned(photo, edit.turns);
  const ratio = ratioOf(photo, edit);
  const { cos, sin } = trig(Math.abs(edit.tilt));
  const tall = Math.min(width / (ratio * cos + sin), height / (ratio * sin + cos));
  return { width: tall * ratio, height: tall };
}

/** The same edit, dragged back if a corner of the frame would leave the photo. */
export function keepInside(photo: Size, edit: Edit): Edit {
  const size = turned(photo, edit.turns);
  const full = largestFrame(photo, edit);
  const frame = { width: full.width / edit.zoom, height: full.height / edit.zoom };
  const { cos, sin } = trig(edit.tilt);
  const within = (value: number, max: number) => Math.min(Math.max(0, max), Math.max(-Math.max(0, max), value));
  // How far the frame's middle is from the photo's, along the photo's own sides
  const dx = -edit.x * frame.width;
  const dy = -edit.y * frame.height;
  const u = within(dx * cos + dy * sin, size.width / 2 - (frame.width * cos + frame.height * Math.abs(sin)) / 2);
  const v = within(dy * cos - dx * sin, size.height / 2 - (frame.width * Math.abs(sin) + frame.height * cos) / 2);
  return { ...edit, x: -(u * cos - v * sin) / frame.width || 0, y: -(u * sin + v * cos) / frame.height || 0 };
}

/** Mirrors what's on screen, so the turns and the drag go the other way too. */
export const mirrored = (e: Edit): Edit => ({ ...e, flip: !e.flip, turns: (4 - e.turns) % 4, tilt: -e.tilt || 0, x: -e.x || 0 });
export const turnedRight = (e: Edit): Edit => ({ ...e, turns: (e.turns + 1) % 4, zoom: 1, x: 0, y: 0 });

/** The part to keep, in whole pixels of `canvas`: the picture after flipping and turning, with the photo in its middle. */
export function cropRect(photo: Size, canvas: Size, edit: Edit) {
  const full = largestFrame(photo, edit);
  const width = Math.max(1, Math.min(canvas.width, Math.round(full.width / edit.zoom)));
  const height = Math.max(1, Math.min(canvas.height, Math.round(full.height / edit.zoom)));
  const within = (value: number, max: number) => Math.round(Math.min(max, Math.max(0, value)));
  return {
    width,
    height,
    originX: within((canvas.width - width) / 2 - edit.x * width, canvas.width - width),
    originY: within((canvas.height - height) / 2 - edit.y * height, canvas.height - height),
  };
}
