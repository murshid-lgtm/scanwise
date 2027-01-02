"use server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, restaurants, reservations } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { parseMoney } from "@/lib/restaurant/money";
import { ONLINE_DEFAULTS } from "@/lib/restaurant/online";
import { sendWa, WA_TEXT } from "@/lib/restaurant/whatsapp";
import { extrasOf } from "@/lib/restaurant/extras";

const str = (fd: FormData, k: string, max = 40) => String(fd.get(k) ?? "").trim().slice(0, max);
const on = (fd: FormData, k: string) => fd.get(k) === "on";
const int = (fd: FormData, k: string, min: number, max: number, d: number) => { const v = Math.round(Number(fd.get(k))); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d; };
const time = (fd: FormData, k: string, d: string) => { const v = str(fd, k, 5); return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : d; };

function back(rid: string, msg: { ok?: string; error?: string; wa?: string }): never {
  const path = `/restaurants/${rid}/online`;
  revalidatePath(path);
  redirect(`${path}?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}${msg.wa ? `&wa=${encodeURIComponent(msg.wa)}` : ""}`);
}

export async function saveOnlineAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const pickup = on(fd, "pickup"), delivery = on(fd, "delivery");
  if (on(fd, "ordering") && !pickup && !delivery) back(rid, { error: "Turn on pickup, delivery or both." });
  await db.update(restaurants).set({ online: {
    ordering: on(fd, "ordering"), pickup, delivery,
    deliveryFee: parseMoney(str(fd, "deliveryFee", 12)) ?? ONLINE_DEFAULTS.deliveryFee, minOrder: parseMoney(str(fd, "minOrder", 12)) ?? 0,
    prepMinutes: int(fd, "prepMinutes", 5, 180, 20), reservations: on(fd, "reservations"), maxParty: int(fd, "maxParty", 1, 100, 10),
    openFrom: time(fd, "openFrom", "12:00"), openTo: time(fd, "openTo", "23:00"),
  } }).where(eq(restaurants.id, rid));
  back(rid, { ok: "Online settings saved." });
}

const STATUSES = ["requested", "confirmed", "seated", "cancelled", "no_show"];
export async function setBookingAction(rid: string, id: string, status: string) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  if (!STATUSES.includes(status)) back(rid, { error: "Unknown status." });
  const [b] = await db.update(reservations).set({ status }).where(and(eq(reservations.id, id), eq(reservations.restaurantId, rid))).returning();
  if (b && status === "confirmed" && extrasOf(r).waBooking) {
    const sent = await sendWa(r, b.phone, "booking", WA_TEXT.booking(r, b));
    if (sent.status === "offered" && sent.link) back(rid, { ok: "Booking updated.", wa: sent.link });
    if (sent.status === "failed") back(rid, { ok: "Booking confirmed. The WhatsApp message didn't go through: see Messages." });
    if (sent.status === "sent") back(rid, { ok: "Booking confirmed and the guest got a WhatsApp message." });
  }
  back(rid, { ok: "Booking updated." });
}
