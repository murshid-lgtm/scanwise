import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db, scans, codes } from "@core/db";
import { RANGES, parseRange, viewerTz } from "@/lib/analytics";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // stop spreadsheet formula injection and quote anything with commas, quotes or line breaks
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Every scan of the owner's codes (or one code) in the range, newest first, as CSV. Capped at 100k rows. */
export async function scansCsv(ownerId: string, rangeParam: string | null, codeId?: string) {
  const range = parseRange(rangeParam ?? undefined);
  const since = new Date(Date.now() - RANGES[range] * 86400_000);
  const tz = await viewerTz();
  const rows = await db.select({ at: scans.at, name: codes.name, slug: codes.slug, device: scans.device, os: scans.os, browser: scans.browser, country: scans.country, variant: scans.variant, isBot: scans.isBot })
    .from(scans).innerJoin(codes, eq(codes.id, scans.codeId))
    .where(and(eq(codes.userId, ownerId), gte(scans.at, since), ...(codeId ? [inArray(codes.id, [codeId])] : [])))
    .orderBy(desc(scans.at)).limit(100_000);
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: tz, dateStyle: "short", timeStyle: "medium" });
  const lines = [["Time (" + tz + ")", "Code", "Short link", "Device", "OS", "Browser", "Country", "Sent by", "Bot"].join(",")];
  for (const r of rows) lines.push([fmt.format(r.at), r.name, r.slug ?? "", r.device, r.os, r.browser, r.country, r.variant ?? "", r.isBot ? "yes" : "no"].map(cell).join(","));
  return new Response("\ufeff" + lines.join("\r\n"), { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="scans-${range}-${new Date().toISOString().slice(0, 10)}.csv"`,
    "Cache-Control": "no-store",
  } });
}
