"use server";
import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, restaurants, type RestaurantExtras, type DeliveryApp } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { DELIVERY_APPS, extrasOf } from "@/lib/restaurant/extras";
import { sendWa } from "@/lib/restaurant/whatsapp";

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const on = (fd: FormData, k: string) => fd.get(k) === "on";
function back(rid: string, msg: { ok?: string; error?: string }, hash = ""): never {
  const path = `/restaurants/${rid}/settings`;
  revalidatePath(path);
  redirect(`${path}?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}${hash}`);
}
async function save(rid: string, patch: Partial<RestaurantExtras>) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  await db.update(restaurants).set({ extras: { ...extrasOf(r), ...patch } }).where(eq(restaurants.id, rid));
  return r;
}

export async function saveGuestExtrasAction(rid: string, fd: FormData) {
  const url = str(fd, "googleReviewUrl", 400);
  if (url && !/^https:\/\/[^\s]+$/.test(url)) back(rid, { error: "The Google review link should start with https://" }, "#feedback");
  await save(rid, { feedback: on(fd, "feedback"), googleReviewUrl: url });
  back(rid, { ok: "Feedback settings saved." }, "#feedback");
}

export async function saveWhatsappAction(rid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const x = extrasOf(r);
  const phoneId = str(fd, "waPhoneId", 30);
  if (phoneId && !/^\d{6,30}$/.test(phoneId)) back(rid, { error: "The phone number ID is the long number from WhatsApp Manager → API setup." }, "#whatsapp");
  const token = str(fd, "waToken", 600);
  await save(rid, {
    waPhoneId: phoneId, waToken: token === "-" ? "" : token || x.waToken,
    waBooking: on(fd, "waBooking"), waReady: on(fd, "waReady"), waPoints: on(fd, "waPoints"),
  });
  back(rid, { ok: "WhatsApp settings saved." }, "#whatsapp");
}

export async function testWhatsappAction(rid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const res = await sendWa(r, str(fd, "to", 20), "test", `Test message from ${r.name} on Tablewise. رسالة تجريبية.`);
  if (res.status === "skipped") back(rid, { error: "Enter a mobile number with its country code." }, "#whatsapp");
  if (res.status === "offered") redirect(res.link!);
  back(rid, res.status === "sent" ? { ok: "Test message sent." } : { error: "WhatsApp didn't accept it. See the reason under Messages." }, "#whatsapp");
}

export async function saveDeliveryAction(rid: string, fd: FormData) {
  const apps: RestaurantExtras["deliveryApps"] = {};
  for (const a of DELIVERY_APPS) {
    const pct = Math.min(60, Math.max(0, Number(str(fd, `pct-${a.id}`, 5)) || 0));
    apps[a.id as DeliveryApp] = { on: on(fd, `on-${a.id}`), commissionPct: Math.round(pct * 10) / 10 };
  }
  await save(rid, { deliveryApps: apps });
  back(rid, { ok: "Delivery apps saved." }, "#delivery");
}

export async function newWebhookSecretAction(rid: string) {
  await save(rid, { webhookSecret: randomBytes(24).toString("base64url") });
  back(rid, { ok: "New secret made. Update it wherever the old one was used." }, "#delivery");
}

export async function savePrintingAction(rid: string, fd: FormData) {
  const paper = str(fd, "paper", 2) === "58" ? "58" : "80";
  await save(rid, { paper, printLogo: on(fd, "printLogo"), staffLocale: str(fd, "staffLocale", 2) === "ar" ? "ar" : "en" });
  back(rid, { ok: "Printing and staff screens saved." }, "#printing");
}
