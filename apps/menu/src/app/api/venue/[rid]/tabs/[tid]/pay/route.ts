import { eq } from "drizzle-orm";
import { db, payments } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { settleIfPaid } from "@/lib/restaurant/ordering";

/** Records a payment taken by staff: cash, card on the bank's terminal, or other (voucher, transfer). */
export const POST = venueRoute(CAN.takePayment, async (a, p, req) => {
  const b = await json<{ method?: string; amount?: number; tip?: number; label?: string; clientKey?: string }>(req);
  const clientKey = typeof b.clientKey === "string" && /^[\w-]{8,64}$/.test(b.clientKey) ? b.clientKey : null;
  // replayed from an offline till: already recorded
  if (clientKey && (await db.select({ id: payments.id }).from(payments).where(eq(payments.clientKey, clientKey))).length) return Response.json({ ok: true, replayed: true });
  const d = await venueTab(a, p.tid);
  if (d.tab.status !== "open") return Response.json({ error: "This bill is closed." }, { status: 400 });
  const method = (["cash", "card", "other"] as const).find((m) => m === b.method);
  const amount = Math.round(b.amount ?? 0);
  const tip = Math.max(0, Math.round(b.tip ?? 0));
  if (!method || amount <= 0) return Response.json({ error: "Enter an amount." }, { status: 400 });
  if (amount > d.due) return Response.json({ error: `Only QAR ${(d.due / 100).toFixed(2)} is left to pay. Put anything extra as a tip or give change.` }, { status: 400 });
  await db.insert(payments).values({ restaurantId: a.restaurant.id, tabId: d.tab.id, method, status: "succeeded", amount, tip, label: b.label?.slice(0, 40) || null, staffId: a.staffId, paidAt: new Date(), clientKey });
  await settleIfPaid(d.tab.id, a.staffId);
  return Response.json({ ok: true });
});
