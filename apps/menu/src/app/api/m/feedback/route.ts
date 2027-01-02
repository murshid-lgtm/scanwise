import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, feedback, tabs, restaurants } from "@core/db";
import { extrasOf } from "@/lib/restaurant/extras";

const body = z.object({ tid: z.string().uuid(), k: z.string().min(8).max(64), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional() });
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** A guest rates a closed bill, once. Returns the Google review link for 4–5 stars. */
export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Pick a rating." }, { status: 400 });
  const [t] = await db.select().from(tabs).where(eq(tabs.id, p.data.tid));
  if (!t || !same(p.data.k, t.guestKey) || t.status !== "closed") return Response.json({ error: "Not found." }, { status: 404 });
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, t.restaurantId));
  const x = extrasOf(r);
  if (!x.feedback) return Response.json({ error: "Not found." }, { status: 404 });
  const url = x.googleReviewUrl && /^https:\/\//.test(x.googleReviewUrl) ? x.googleReviewUrl : null;
  const toGoogle = p.data.rating >= 4 && !!url;
  await db.insert(feedback).values({ restaurantId: r.id, tabId: t.id, rating: p.data.rating, comment: p.data.comment || null, name: t.customerName, phone: t.loyaltyPhone || t.customerPhone, toGoogle })
    .onConflictDoNothing({ target: feedback.tabId });
  return Response.json({ ok: true, google: toGoogle ? url : null });
}
