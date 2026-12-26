import { eq } from "drizzle-orm";
import { db, payments } from "@core/db";
import { CAN } from "@/lib/restaurant/access";
import { venueRoute, venueTab, json } from "@/lib/restaurant/venue-api";
import { provider, returnUrlFor } from "@/lib/restaurant/pay";

/** Starts a card payment the guest finishes on their own phone (shown as a QR on the POS). */
export const POST = venueRoute(CAN.takePayment, async (a, p, req) => {
  const b = await json<{ amount?: number }>(req);
  const d = await venueTab(a, p.tid);
  const prov = provider(a.restaurant.payProvider);
  if (!prov) return Response.json({ error: "Card payments by phone aren't set up. Choose a provider in Settings." }, { status: 409 });
  const amount = Math.min(d.due, Math.round(b.amount ?? d.due));
  if (amount <= 0) return Response.json({ error: "Nothing to pay." }, { status: 400 });
  const [pay] = await db.insert(payments).values({ restaurantId: a.restaurant.id, tabId: d.tab.id, method: "online", provider: prov.id, amount, tip: 0, label: "Pay link", staffId: a.staffId }).returning();
  const c = await prov.createCheckout({ payment: pay, tab: d.tab, restaurant: a.restaurant, returnUrl: returnUrlFor(pay.id), customer: { name: d.tab.customerName, phone: d.tab.customerPhone } });
  await db.update(payments).set({ providerRef: c.ref === pay.id ? pay.id : `${pay.id}:${c.ref}`.slice(0, 120) }).where(eq(payments.id, pay.id));
  return Response.json({ url: c.url, paymentId: pay.id });
});
