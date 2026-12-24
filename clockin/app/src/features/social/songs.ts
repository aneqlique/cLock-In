import type { Song } from '@/lib/types';

export const PREVIEW_SECONDS = 30;
export const PART_LENGTHS = [5, 10, 15, PREVIEW_SECONDS];

/** Keeps a part inside the preview, on tenths of a second. */
export const partStart = (start: number, length: number) =>
  Math.round(Math.min(Math.max(start, 0), PREVIEW_SECONDS - length) * 10) / 10;

type Result = { trackName?: string; artistName?: string; artworkUrl100?: string; previewUrl?: string; trackViewUrl?: string };

/** Keeps the songs a post can use: they need a cover and a preview. */
export const toSongs = (results: Result[]): Song[] =>
  results.flatMap((r) =>
    r.trackName && r.artistName && r.artworkUrl100 && r.previewUrl && r.trackViewUrl
      ? [{ title: r.trackName, artist: r.artistName, artwork: r.artworkUrl100.replace('100x100bb', '200x200bb'), preview: r.previewUrl, link: r.trackViewUrl, start: 0, length: PREVIEW_SECONDS }]
      : []
  );

/** Apple's free iTunes search. It needs no account or key. */
export async function searchSongs(term: string, signal?: AbortSignal): Promise<Song[]> {
  const res = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${encodeURIComponent(term)}`, { signal });
  if (!res.ok) throw new Error(`Song search failed (${res.status})`);
  return toSongs((await res.json()).results ?? []);
}
