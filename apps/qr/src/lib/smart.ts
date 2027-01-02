import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, scans, type LinkRule, type AbTest } from "@core/db";

type Visitor = { device: string; os: string | null; country: string | null };

const localTime = (tz: string, d = new Date()) => {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), time: `${p.hour}:${p.minute}`, stamp: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}` };
};
const inWindow = (t: string, from: string, to: string) => (from <= to ? t >= from && t < to : t >= from || t < to);

function matches(r: LinkRule, v: Visitor, tz: string) {
  if (r.kind === "device") {
    const os = (v.os ?? "").toLowerCase();
    if (r.value === "ios") return os === "ios" || os === "ipados";
    if (r.value === "android") return os === "android";
    return v.device === "desktop";
  }
  if (r.kind === "country") return !!v.country && v.country === r.value.toUpperCase();
  const t = localTime(tz);
  // "2027-02-01T09:00" compares correctly as text
  if (r.kind === "date") return t.stamp >= r.from && (!r.to || t.stamp < r.to);
  return r.days.includes(t.day) && inWindow(t.time, r.from, r.to);
}

/** Where this scan goes: the first matching rule, else an A/B pick, else the code's own link. */
export function pickDestination(base: string, rules: LinkRule[], ab: AbTest | null, v: Visitor, tz = "Asia/Qatar"): { url: string; variant: string | null } {
  for (const r of rules) if (matches(r, v, tz)) return { url: r.url, variant: `rule:${r.kind === "time" ? `time ${r.from}-${r.to}` : r.kind === "date" ? `from ${r.from.replace("T", " ")}` : r.value}` };
  if (ab?.enabled && ab.variants.length > 1) {
    const total = ab.variants.reduce((a, x) => a + Math.max(0, x.weight), 0);
    let roll = Math.random() * total;
    for (const x of ab.variants) { roll -= Math.max(0, x.weight); if (roll <= 0) return { url: x.url, variant: `ab:${x.label}` }; }
  }
  return { url: base, variant: null };
}

export async function variantCounts(codeId: string) {
  return db.select({ variant: scans.variant, n: sql<number>`count(*)::int` }).from(scans)
    .where(and(eq(scans.codeId, codeId), eq(scans.isBot, false))).groupBy(scans.variant).orderBy(sql`2 desc`);
}
