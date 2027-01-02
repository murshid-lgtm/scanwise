import "server-only";
import { after } from "next/server";
import { and, eq, gte, lte, inArray, like, sql } from "drizzle-orm";
import { db, waMessages, reservations, type Restaurant } from "@core/db";
import { menuUrl } from "@core/lib/apps";
import { extrasOf } from "./extras";
import { fmtDateTime } from "./time";

/** Digits only with the country code; bare 8-digit Qatar numbers get +974. */
export function waNumber(phone: string | null | undefined) {
  let d = String(phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (d.length === 8) d = `974${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}
export const waLink = (to: string, text: string) => `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
export const waConfigured = (r: Restaurant) => { const x = extrasOf(r); return !!(x.waPhoneId && x.waToken); };

type Kind = "booking" | "reminder" | "ready" | "points" | "receipt" | "test";

/**
 * Sends a WhatsApp message through the restaurant's own WhatsApp Cloud API number when it's set up,
 * and logs it either way. Without the API the message is logged as "offered" and staff get a one-tap link.
 * Note: WhatsApp only delivers free-form text inside a 24-hour window after the guest last wrote;
 * outside it Meta rejects the message and it's logged as failed with Meta's reason.
 */
export async function sendWa(r: Restaurant, phone: string | null | undefined, kind: Kind | `${Kind}:${string}`, body: string) {
  const to = waNumber(phone);
  if (!to) return { status: "skipped" as const, link: null };
  const x = extrasOf(r);
  if (!(x.waPhoneId && x.waToken)) {
    await db.insert(waMessages).values({ restaurantId: r.id, to, kind, body, status: "offered" });
    return { status: "offered" as const, link: waLink(to, body) };
  }
  let status = "sent", error: string | null = null;
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(x.waPhoneId)}/messages`, {
      method: "POST", headers: { authorization: `Bearer ${x.waToken}`, "content-type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: true } }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) { status = "failed"; error = ((await res.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message?.slice(0, 300) ?? `HTTP ${res.status}`; }
  } catch (e) { status = "failed"; error = (e as Error).message.slice(0, 300); }
  await db.insert(waMessages).values({ restaurantId: r.id, to, kind, body, status, error });
  return { status: status as "sent" | "failed", link: waLink(to, body) };
}

/** Runs after the response is sent, so a slow WhatsApp never holds up the till. */
export function sendWaLater(r: Restaurant, phone: string | null | undefined, kind: Parameters<typeof sendWa>[2], body: string) {
  if (!waNumber(phone)) return;
  try { after(() => sendWa(r, phone, kind, body).catch(() => {})); } catch { void sendWa(r, phone, kind, body).catch(() => {}); }
}

const nm = (r: Restaurant) => (r.nameAr ? `${r.name} | ${r.nameAr}` : r.name);

export const WA_TEXT = {
  booking: (r: Restaurant, b: { name: string; partySize: number; at: Date; guestKey: string; id: string }) =>
    `${nm(r)}: your table for ${b.partySize} on ${fmtDateTime(b.at, r.timezone)} is confirmed. See or change it: ${menuUrl()}/o/${r.slug}/booking/${b.id}?k=${b.guestKey}\n\nتم تأكيد حجزك لـ ${b.partySize} أشخاص.`,
  reminder: (r: Restaurant, b: { partySize: number; at: Date }) =>
    `${nm(r)}: see you soon! Your table for ${b.partySize} is at ${fmtDateTime(b.at, r.timezone)}.\n\nنراك قريباً! موعد حجزك ${fmtDateTime(b.at, r.timezone)}.`,
  ready: (r: Restaurant, o: { number: number; kind: string }) =>
    `${nm(r)}: order #${o.number} is ready${o.kind === "delivery" ? " and on its way soon" : " for pickup"}.\n\nطلبك رقم ${o.number} جاهز.`,
  points: (r: Restaurant, p: { earned: number; total: number; receipt: string }) =>
    `${nm(r)}: thanks for visiting! You earned ${p.earned} points (${p.total} in total). Your receipt, and a quick rating: ${p.receipt}\n\nشكراً لزيارتك! ربحت ${p.earned} نقطة.`,
  receipt: (r: Restaurant, url: string) => `${nm(r)}: thanks for visiting! Your receipt: ${url}\n\nشكراً لزيارتك! إيصالك: ${url}`,
};

/** Confirmed bookings 1–3 hours away get one reminder. Called from the POS refresh, at most every 10 minutes per restaurant. */
const lastRun = new Map<string, number>();
export async function sendDueReminders(r: Restaurant) {
  const x = extrasOf(r);
  if (!x.waBooking || !(x.waPhoneId && x.waToken)) return;
  const now = Date.now();
  if ((lastRun.get(r.id) ?? 0) > now - 10 * 60_000) return;
  lastRun.set(r.id, now);
  const due = await db.select().from(reservations).where(and(eq(reservations.restaurantId, r.id), eq(reservations.status, "confirmed"),
    gte(reservations.at, new Date(now + 60 * 60_000)), lte(reservations.at, new Date(now + 3 * 60 * 60_000))));
  if (!due.length) return;
  const done = await db.select({ kind: waMessages.kind }).from(waMessages)
    .where(and(eq(waMessages.restaurantId, r.id), like(waMessages.kind, "reminder:%"), inArray(waMessages.kind, due.map((b) => `reminder:${b.id}`)), gte(waMessages.createdAt, sql`now() - interval '1 day'`)));
  const sent = new Set(done.map((d) => d.kind));
  for (const b of due) if (!sent.has(`reminder:${b.id}`)) await sendWa(r, b.phone, `reminder:${b.id}`, WA_TEXT.reminder(r, b));
}
