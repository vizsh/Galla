/* Calendar dates as YYYY-MM-DD strings, with arithmetic in whole days (UTC, so no DST surprises). */

const DAY = 86_400_000;

export function dayNum(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
}

export function fromDayNum(n: number): string {
  const d = new Date(n * DAY);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export const addDays = (iso: string, n: number) => fromDayNum(dayNum(iso) + n);
export const diffDays = (a: string, b: string) => dayNum(a) - dayNum(b);
/** 0 = Sunday. */
export const weekday = (iso: string) => (((dayNum(iso) + 4) % 7) + 7) % 7;
export const dayOfMonth = (iso: string) => Number(iso.slice(8, 10));
export const monthOf = (iso: string) => Number(iso.slice(5, 7));

/** The local calendar date of a moment. */
export function localISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Monday of the week that holds this date. */
export function weekStart(iso: string): string {
  const wd = weekday(iso);
  return addDays(iso, wd === 0 ? -6 : 1 - wd);
}

export const monthStart = (iso: string) => iso.slice(0, 8) + "01";
