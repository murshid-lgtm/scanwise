// Dates in the restaurant's own time zone (business day, time-based menus).

export function localParts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, hour: Number(p.hour) };
}
export const businessDate = (tz: string, d = new Date()) => localParts(d, tz).date;

/** "HH:MM" window, may wrap past midnight (e.g. 18:00–02:00 for suhoor). Empty = always. */
export function inWindow(now: string, from?: string | null, to?: string | null) {
  if (!from || !to) return true;
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

export function fmtDateTime(d: Date | string, tz: string) {
  return new Date(d).toLocaleString("en-GB", { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
export function fmtTime(d: Date | string, tz: string) {
  return new Date(d).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
}
/** UTC instant for local midnight of a YYYY-MM-DD date in tz. */
export function startOfLocalDay(date: string, tz: string) {
  const guess = new Date(`${date}T00:00:00Z`);
  const p = localParts(guess, tz);
  const shown = new Date(`${p.date}T${p.time}:00Z`).getTime();
  return new Date(guess.getTime() - (shown - guess.getTime()));
}
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
