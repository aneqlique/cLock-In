export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** 1 = Monday … 7 = Sunday */
export const isoWeekday = (d: Date) => d.getDay() || 7;
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Monday */
export const weekStart = (d: Date) => addDays(d, 1 - isoWeekday(d));
export const isSameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** "2026-01-05": the local day, as sent to the backend. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Local midnight of a dateKey, or null when it isn't one. */
export function parseDateKey(value?: string | null): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** Minutes since midnight for "HH:mm", or null. */
export function parseTime(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}

/** 545 → "09:05". Wraps past midnight. */
export const toHHmm = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

/** "09:00-10:30" → [540, 630], or null. */
export function parseRange(range: string): [number, number] | null {
  const parts = range.split('-');
  if (parts.length !== 2) return null;
  const start = parseTime(parts[0]);
  const end = parseTime(parts[1]);
  return start === null || end === null ? null : [start, end];
}

/** Minutes since midnight → "2:05 PM" or "14:05". */
export function formatMinutes(minutes: number, use24h: boolean): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (use24h) return toHHmm(m);
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${pad(m % 60)} ${h >= 12 ? 'PM' : 'AM'}`;
}

export const formatClock = (d: Date, use24h: boolean) => formatMinutes(d.getHours() * 60 + d.getMinutes(), use24h);

/** Dial label: "06", or "6a" / "12p" in 12-hour mode. */
export const formatHourLabel = (hour: number, use24h: boolean) =>
  use24h ? pad(hour) : `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}`;

/** "09:00-10:30" → "9:00 AM – 10:30 AM". Falls back to the raw text. */
export function formatRange(range: string, use24h: boolean): string {
  const r = parseRange(range);
  return r ? `${formatMinutes(r[0], use24h)} – ${formatMinutes(r[1], use24h)}` : range;
}

/** "2h 30m", "45m" */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ') || '0m';
}

/** "Tue, Oct 27" */
export const formatDay = (d: Date) => `${WEEKDAYS[isoWeekday(d) - 1]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;

export function greeting(d: Date): string {
  const h = d.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** "now", "5m", "3h", "Yesterday", "4d", then "Oct 27, 2026" */
export function timeAgo(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const minutes = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
