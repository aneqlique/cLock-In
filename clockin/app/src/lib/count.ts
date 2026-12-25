/** 950, 1.2K, 17K, 3.4M: short enough to sit next to an icon. */
export function shortCount(n: number): string {
  if (n < 1000) return String(n);
  const [size, unit] = n < 1_000_000 ? [n / 1000, 'K'] : [n / 1_000_000, 'M'];
  // Rounds down, so 999,999 isn't "1000K"
  return `${size < 10 ? Math.floor(size * 10) / 10 : Math.floor(size)}${unit}`;
}
