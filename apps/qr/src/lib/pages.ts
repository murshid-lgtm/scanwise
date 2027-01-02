import "server-only";
import { eq } from "drizzle-orm";
import { db, codes } from "@core/db";
import { isPageType } from "@core/lib/qr/types";

/** A live page code by slug, or null (missing, deleted, paused, ended, or not a page type). */
export async function livePage(slug: string) {
  if (!/^[0-9A-Za-z]{6,16}$/.test(slug)) return null;
  const [c] = await db.select().from(codes).where(eq(codes.slug, slug));
  if (!c || !isPageType(c.type) || c.status !== "active" || (c.expiresAt && c.expiresAt.getTime() <= Date.now())) return null;
  return c;
}
