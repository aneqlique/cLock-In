import { useReducer } from 'react';

const known = new Map<string, number>();
const GUESS = 4 / 5;

/**
 * Width divided by height of each photo. Uploaded photos don't say their size,
 * so it's learned when they load (pass `learn` to Photo) and remembered.
 */
export function useRatios(images: string[]) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const learn = (uri: string, ratio: number) => {
    if (known.get(uri) === ratio) return;
    known.set(uri, ratio);
    redraw();
  };
  return { ratios: images.map((uri) => known.get(uri) ?? GUESS), learn };
}
