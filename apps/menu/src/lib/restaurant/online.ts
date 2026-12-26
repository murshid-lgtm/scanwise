import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, tabs, orderItems, reservations, payments, type Restaurant, type OnlineSettings } from "@core/db";
import { placeOrder, priceLines, createTab, tabDetail, newKey, OrderError, type LineInput } from "./ordering";
import { cleanPhone } from "./offers";
import { inWindow, localParts, startOfLocalDay } from "./time";
import { provider, returnUrlFor } from "./pay";

export const ONLINE_DEFAULTS: OnlineSettings = {
  ordering: false, pickup: true, delivery: false, deliveryFee: 1000, minOrder: 0, prepMinutes: 20,
  reservations: false, maxParty: 10, openFrom: "12:00", openTo: "23:00",
};
export const onlineOf = (r: Pick<Restaurant, "online">): OnlineSettings => ({ ...ONLINE_DEFAULTS, ...(r.online ?? {}) });
export const openNow = (r: Restaurant) => { const o = onlineOf(r); return inWindow(localParts(new Date(), r.timezone).time, o.openFrom, o.openTo); };

export type OnlineOrderInput = { kind: "takeaway" | "delivery"; name: string; phone: string; address?: string; note?: string; lines: LineInput[] };

/** A pickup or delivery order from the restaurant's own ordering page. */
export async function placeOnlineOrder(r: Restaurant, o: OnlineOrderInput) {
  const s = onlineOf(r);
  if (!s.ordering || !r.acceptingOrders) throw new OrderError("Online ordering is closed right now.");
  if (!openNow(r)) throw new OrderError(`We take online orders ${s.openFrom}–${s.openTo}.`);
  if (o.kind === "delivery" && !s.delivery) throw new OrderError("We don't deliver at the moment. Choose pickup.");
  if (o.kind === "takeaway" && !s.pickup) throw new OrderError("Pickup isn't available. Choose delivery.");
  const phone = cleanPhone(o.phone);
  if (!phone) throw new OrderError("Enter a mobile number we can call about your order.");
  const name = o.name.trim().slice(0, 60);
  if (!name) throw new OrderError("Enter your name.");
  const address = o.kind === "delivery" ? (o.address ?? "").trim().slice(0, 300) : null;
  if (o.kind === "delivery" && (!address || address.length < 8)) throw new OrderError("Enter the delivery address: area, street, building and door.");
  // a light brake: three open online orders per phone in 15 minutes
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(tabs)
    .where(and(eq(tabs.restaurantId, r.id), eq(tabs.channel, "online"), eq(tabs.customerPhone, phone), gte(tabs.openedAt, new Date(Date.now() - 15 * 60_000))));
  if (n >= 3) throw new OrderError("You've placed a few orders already. Please call the restaurant.");

  // check the minimum before anything reaches the kitchen or the stock
  const priced = await priceLines(r, o.lines, false);
  if (priced.reduce((a, l) => a + l.unitPrice * l.qty, 0) < s.minOrder) throw new OrderError(`The minimum for online orders is QAR ${(s.minOrder / 100).toFixed(2)}.`);

  const tab = await createTab(r, { kind: o.kind, channel: "online", customerName: name, customerPhone: phone });
  const pickupAt = new Date(Date.now() + s.prepMinutes * 60_000 + (o.kind === "delivery" ? 20 * 60_000 : 0));
  await db.update(tabs).set({ deliveryAddress: address, pickupAt, loyaltyPhone: phone, serviceWaived: true }).where(eq(tabs.id, tab.id));
  try {
    const ord = await placeOrder(r, tab, o.lines, { source: "online", note: o.note || null });
    if (o.kind === "delivery" && s.deliveryFee > 0)
      await db.insert(orderItems).values({ orderId: ord.id, tabId: tab.id, menuItemId: null, name: "Delivery", nameAr: "التوصيل", unitPrice: s.deliveryFee, qty: 1, mods: [] });
    return { tab: { ...tab, pickupAt }, number: ord.number };
  } catch (e) {
    // nothing half-made: a failed order leaves no empty bill on the POS (placeOrder is all-or-nothing)
    await db.delete(tabs).where(and(eq(tabs.id, tab.id), sql`not exists (select 1 from "order" where tab_id = ${tab.id})`));
    throw e;
  }
}

/** Starts a card payment for the whole bill (online orders pay up front when the restaurant takes cards). */
export async function startOnlinePayment(r: Restaurant, tabId: string) {
  const prov = provider(r.payProvider);
  if (!r.guestPay || !prov) return null;
  const d = await tabDetail(tabId);
  if (!d || d.due <= 0) return null;
  const [pay] = await db.insert(payments).values({ restaurantId: r.id, tabId, method: "online", provider: prov.id, status: "pending", amount: d.due, tip: 0, label: "Online order" }).returning();
  try {
    const c = await prov.createCheckout({ payment: pay, tab: d.tab, restaurant: r, returnUrl: returnUrlFor(pay.id) });
    await db.update(payments).set({ providerRef: c.ref === pay.id ? pay.id : `${pay.id}:${c.ref}`.slice(0, 120) }).where(eq(payments.id, pay.id));
    return c.url;
  } catch {
    await db.update(payments).set({ status: "failed" }).where(eq(payments.id, pay.id));
    return null;
  }
}

/* ─── Reservations ─── */

export type BookingInput = { name: string; phone: string; partySize: number; date: string; time: string; note?: string };

export async function requestBooking(r: Restaurant, b: BookingInput) {
  const s = onlineOf(r);
  if (!s.reservations) throw new OrderError("This restaurant isn't taking bookings online.");
  const phone = cleanPhone(b.phone);
  if (!phone) throw new OrderError("Enter a mobile number so the restaurant can confirm.");
  const name = b.name.trim().slice(0, 60);
  if (!name) throw new OrderError("Enter your name.");
  if (!Number.isInteger(b.partySize) || b.partySize < 1 || b.partySize > s.maxParty) throw new OrderError(`Book for 1 to ${s.maxParty} people. For bigger groups, please call.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) throw new OrderError("Pick a date and time.");
  if (!inWindow(b.time, s.openFrom, s.openTo)) throw new OrderError(`Bookings are for ${s.openFrom}–${s.openTo}.`);
  const day = startOfLocalDay(b.date, r.timezone);
  const [h, m] = b.time.split(":").map(Number);
  const at = new Date(day.getTime() + (h * 60 + m) * 60_000);
  if (at.getTime() < Date.now() + 30 * 60_000) throw new OrderError("Pick a time at least 30 minutes from now.");
  if (at.getTime() > Date.now() + 60 * 86_400_000) throw new OrderError("Bookings open up to 60 days ahead.");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(reservations)
    .where(and(eq(reservations.restaurantId, r.id), eq(reservations.phone, phone), gte(reservations.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= 3) throw new OrderError("You've made a few bookings in the last hour. Please call the restaurant.");
  const [row] = await db.insert(reservations).values({ restaurantId: r.id, name, phone, partySize: b.partySize, at, note: b.note?.trim().slice(0, 300) || null, guestKey: newKey(12) }).returning();
  return row;
}

export const BOOKING_STATUS: Record<string, string> = { requested: "Waiting for the restaurant to confirm", confirmed: "Confirmed", seated: "Seated", cancelled: "Cancelled", no_show: "Marked as no-show" };
