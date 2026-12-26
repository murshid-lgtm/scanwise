import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, codes } from "@core/db";
import { newSlug, shortUrl } from "@core/lib/codes";
import { DEFAULT_DESIGN, type Design } from "@core/lib/qr/render";
import { qrUrl } from "@core/lib/apps";

/*
 * The link between Tablewise and Scanwise. Tablewise never writes QR codes itself: it asks for a
 * table code here. Each one is a normal editable Scanwise code (type "menu") owned by the restaurant
 * owner, so it gets Scanwise's designs, downloads, short link and scan analytics. Scanning it
 * (Scanwise /r/<slug>) sends the guest to the table's page on Tablewise.
 */

export type TableCodeInput = { name: string; label: string; path: string };
const TABLE_DESIGN: Design = { ...DEFAULT_DESIGN, pattern: "soft", corner: "round", frame: "bottom", frameText: "SCAN TO ORDER" } as Design;

export async function createTableCode(ownerId: string, t: TableCodeInput) {
  const [c] = await db.insert(codes).values({
    userId: ownerId, name: t.name, type: "menu", dynamic: true, slug: newSlug(),
    data: { path: t.path, label: t.label }, design: TABLE_DESIGN,
  }).returning({ id: codes.id });
  return c.id;
}

export async function updateTableCode(codeId: string, t: TableCodeInput) {
  await db.update(codes).set({ name: t.name, data: { path: t.path, label: t.label }, updatedAt: new Date() }).where(and(eq(codes.id, codeId), eq(codes.type, "menu")));
}

export async function setTableCodeLive(codeId: string, live: boolean) {
  await db.update(codes).set({ status: live ? "active" : "paused", updatedAt: new Date() }).where(and(eq(codes.id, codeId), eq(codes.type, "menu")));
}

export async function deleteTableCodes(codeIds: string[]) {
  if (!codeIds.length) return;
  await db.update(codes).set({ status: "deleted", deletedAt: new Date(), data: {}, design: {}, name: "deleted" }).where(and(inArray(codes.id, codeIds), eq(codes.type, "menu")));
}

/** What Tablewise shows for each table code: the image data, short link and where to style it in Scanwise. */
export async function tableCodeInfo(codeIds: string[]) {
  if (!codeIds.length) return [];
  const rows = await db.select().from(codes).where(and(inArray(codes.id, codeIds), eq(codes.type, "menu")));
  return rows.map((c) => ({
    id: c.id, status: c.status, design: c.design as Design,
    link: c.slug ? shortUrl(c.slug) : null,
    styleUrl: `${qrUrl()}/dashboard/codes/${c.id}`,
    statsUrl: `${qrUrl()}/dashboard/codes/${c.id}?tab=stats`,
  }));
}
