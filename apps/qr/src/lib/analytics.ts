import "server-only";
import { sql, and, eq, gte, inArray, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { db, scans, codes } from "@core/db";

export async function viewerTz() {
  const tz = (await cookies()).get("tz")?.value ?? "UTC";
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "UTC"; }
}

export const RANGES = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 } as const;
export type RangeKey = keyof typeof RANGES;
export const parseRange = (r?: string): RangeKey => (r && r in RANGES ? (r as RangeKey) : "30d");

export type Stats = {
  total: number; bots: number; days: { day: string; n: number }[];
  devices: { k: string; n: number }[]; browsers: { k: string; n: number }[]; os: { k: string; n: number }[]; countries: { k: string; n: number }[];
  top: { id: string; name: string; n: number }[];
};

/** Aggregates human scans for the given codes over the range, bucketed by day in the viewer's time zone. */
export async function getStats(userId: string, range: RangeKey, codeId?: string): Promise<Stats> {
  const tz = await viewerTz();
  const days = RANGES[range];
  const since = new Date(Date.now() - days * 86400_000);
  const owned = db.select({ id: codes.id }).from(codes).where(and(eq(codes.userId, userId), ne(codes.status, "deleted"), ...(codeId ? [eq(codes.id, codeId)] : [])));
  const base = and(inArray(scans.codeId, owned), gte(scans.at, since));
  const human = and(base, eq(scans.isBot, false));

  const group = async (col: typeof scans.device | typeof scans.browser | typeof scans.os | typeof scans.country) =>
    (await db.select({ k: sql<string>`coalesce(${col}, 'Unknown')`, n: sql<number>`count(*)::int` }).from(scans).where(human).groupBy(sql`1`).orderBy(sql`2 desc`).limit(8));

  const dayExpr = sql<string>`to_char(date_trunc('day', ${scans.at} at time zone ${tz}), 'YYYY-MM-DD')`;
  const [counts, perDay, devices, browsers, os, countries, top] = await Promise.all([
    db.select({ human: sql<number>`count(*) filter (where not ${scans.isBot})::int`, bots: sql<number>`count(*) filter (where ${scans.isBot})::int` }).from(scans).where(base),
    db.select({ day: dayExpr, n: sql<number>`count(*)::int` }).from(scans).where(human).groupBy(sql`1`).orderBy(sql`1`),
    group(scans.device), group(scans.browser), group(scans.os), group(scans.country),
    codeId ? Promise.resolve([]) : db.select({ id: codes.id, name: codes.name, n: sql<number>`count(${scans.id})::int` }).from(scans).innerJoin(codes, eq(scans.codeId, codes.id)).where(human).groupBy(codes.id, codes.name).orderBy(sql`3 desc`).limit(5),
  ]);

  // fill empty days so the chart has a point per day
  const map = new Map(perDay.map((d) => [d.day, d.n]));
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const series: { day: string; n: number }[] = [];
  for (let i = days - 1; i >= 0; i--) { const day = fmt.format(new Date(Date.now() - i * 86400_000)); series.push({ day, n: map.get(day) ?? 0 }); }

  return { total: counts[0]?.human ?? 0, bots: counts[0]?.bots ?? 0, days: series, devices, browsers, os, countries, top };
}

/** Scan totals per code for the list view. */
export async function scanCounts(userId: string) {
  const since = new Date(Date.now() - 30 * 86400_000);
  const rows = await db.select({
    id: codes.id,
    total: sql<number>`count(${scans.id}) filter (where not ${scans.isBot})::int`,
    recent: sql<number>`count(${scans.id}) filter (where not ${scans.isBot} and ${scans.at} >= ${since.toISOString()})::int`,
  }).from(codes).leftJoin(scans, eq(scans.codeId, codes.id)).where(and(eq(codes.userId, userId), ne(codes.status, "deleted"))).groupBy(codes.id);
  return new Map(rows.map((r) => [r.id, r]));
}
