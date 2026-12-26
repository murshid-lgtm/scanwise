import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, payments } from "@core/db";
import { tableByToken, canPayOnline } from "@/lib/restaurant/guest";
import { openTabFor, tabDetail } from "@/lib/restaurant/ordering";
import { provider, returnUrlFor } from "@/lib/restaurant/pay";

const body = z.object({
  token: z.string(),
  amount: z.number().int().positive(),
  tip: z.number().int().min(0).max(1_000_00),
  label: z.string().max(40).optional(),
});

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Check the amount and try again." }, { status: 400 });
  const row = await tableByToken(p.data.token);
  if (!row) return Response.json({ error: "Not found" }, { status: 404 });
  const { restaurant: r, table } = row;
  if (!canPayOnline(r)) return Response.json({ error: "Paying from your phone isn't switched on here. Please pay the waiter." }, { status: 409 });
  const tab = await openTabFor(table.id);
  const d = tab ? await tabDetail(tab.id) : null;
  if (!d || d.due <= 0) return Response.json({ error: "There's nothing left to pay on this table." }, { status: 409 });
  if (p.data.amount > d.due) return Response.json({ error: `Only QAR ${(d.due / 100).toFixed(2)} is left to pay.` }, { status: 400 });
  const prov = provider(r.payProvider)!;
  const [pay] = await db.insert(payments).values({ restaurantId: r.id, tabId: d.tab.id, method: "online", provider: prov.id, status: "pending", amount: p.data.amount, tip: p.data.tip, label: p.data.label ?? "Guest phone" }).returning();
  try {
    const c = await prov.createCheckout({ payment: pay, tab: d.tab, restaurant: r, returnUrl: returnUrlFor(pay.id) });
    await db.update(payments).set({ providerRef: c.ref === pay.id ? pay.id : `${pay.id}:${c.ref}`.slice(0, 120) }).where(eq(payments.id, pay.id));
    return Response.json({ url: c.url });
  } catch (e) {
    await db.update(payments).set({ status: "failed" }).where(eq(payments.id, pay.id));
    return Response.json({ error: e instanceof Error ? e.message : "The payment couldn't start." }, { status: 502 });
  }
}
