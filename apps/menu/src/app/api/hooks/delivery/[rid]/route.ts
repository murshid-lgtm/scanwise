import { createHash, timingSafeEqual } from "crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, restaurants, tabs, menuItems } from "@core/db";
import { createTab, placeOrder, OrderError } from "@/lib/restaurant/ordering";
import { DELIVERY_APPS, extrasOf } from "@/lib/restaurant/extras";

/**
 * Orders pushed in from a delivery app or an aggregator (Deliverect, Otter, Zapier…):
 *   POST /api/hooks/delivery/<restaurant id>
 *   Authorization: Bearer <the restaurant's webhook secret>
 *   { "app": "talabat", "ref": "TB-123", "customerName": "…", "note": "…",
 *     "items": [{ "id": "<menu item id>" | "name": "Chicken shawarma", "qty": 2, "note": "no garlic" }] }
 * The order lands on the kitchen screen and the POS as that app's bill. Sending the same app + ref twice is safe.
 */
const body = z.object({
  app: z.enum(DELIVERY_APPS.map((a) => a.id) as [string, ...string[]]),
  ref: z.string().trim().min(1).max(40),
  customerName: z.string().trim().max(60).optional(),
  note: z.string().trim().max(200).optional(),
  items: z.array(z.object({ id: z.string().uuid().optional(), name: z.string().trim().max(120).optional(), qty: z.number().int().min(1).max(50), note: z.string().trim().max(140).optional() })).min(1).max(60),
});

export async function POST(req: Request, { params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(rid)) return Response.json({ error: "Unknown restaurant." }, { status: 404 });
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, rid));
  const secret = r ? extrasOf(r).webhookSecret : "";
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const ok = !!secret && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!r || !ok) return Response.json({ error: "Wrong or missing secret." }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Check the order." }, { status: 400 });
  const b = p.data;
  const x = extrasOf(r);
  if (!x.deliveryApps[b.app as keyof typeof x.deliveryApps]?.on) return Response.json({ error: `${b.app} isn't switched on for this restaurant.` }, { status: 400 });

  const menu = await db.select({ id: menuItems.id, name: menuItems.name, nameAr: menuItems.nameAr }).from(menuItems).where(and(eq(menuItems.restaurantId, r.id), eq(menuItems.active, true)));
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const missing: string[] = [];
  const lines = b.items.map((i) => {
    const m = i.id ? menu.find((x) => x.id === i.id) : menu.find((x) => norm(x.name) === norm(i.name ?? "") || (x.nameAr && norm(x.nameAr) === norm(i.name ?? "")));
    if (!m) missing.push(i.name ?? i.id ?? "?");
    return { itemId: m?.id ?? "", qty: i.qty, optionIds: [] as string[], note: i.note };
  });
  if (missing.length) return Response.json({ error: `Not on the menu: ${missing.join(", ")}. Use the same names as the menu, or the item ids.` }, { status: 422 });

  const [existing] = await db.select().from(tabs).where(and(eq(tabs.restaurantId, r.id), eq(tabs.deliveryApp, b.app), eq(tabs.externalRef, b.ref)));
  if (existing) return Response.json({ ok: true, tabId: existing.id, duplicate: true });
  const tab = await createTab(r, { kind: "delivery", channel: "delivery_app", deliveryApp: b.app, externalRef: b.ref, customerName: b.customerName || null });
  try {
    const o = await placeOrder(r, tab, lines, { source: b.app, note: b.note, clientKey: `hook-${createHash("sha256").update(`${r.id}|${b.app}|${b.ref}`).digest("hex").slice(0, 40)}` });
    return Response.json({ ok: true, tabId: tab.id, number: o.number }, { status: 201 });
  } catch (e) {
    await db.update(tabs).set({ status: "void", closedAt: new Date() }).where(eq(tabs.id, tab.id));
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
