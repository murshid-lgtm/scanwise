"use server";
import { and, eq, not } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, restaurants, promos, priceRules, menuCategories } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { parseMoney } from "@/lib/restaurant/money";
import { cleanCode } from "@/lib/restaurant/offers";

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (fd: FormData, k: string, min: number, max: number, d: number) => { const v = Math.round(Number(fd.get(k))); return Number.isFinite(v) && String(fd.get(k) ?? "").trim() !== "" ? Math.min(max, Math.max(min, v)) : d; };
const time = (fd: FormData, k: string) => { const v = str(fd, k, 5); return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null; };
const day = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function back(rid: string, msg: { ok?: string; error?: string }): never {
  const path = `/restaurants/${rid}/offers`;
  revalidatePath(path);
  redirect(`${path}?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}`);
}

export async function saveLoyaltyAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const rewardValue = parseMoney(str(fd, "rewardValue", 12));
  if (!rewardValue) back(rid, { error: "Enter what a reward is worth, e.g. 10.00." });
  await db.update(restaurants).set({ loyalty: {
    enabled: fd.get("enabled") === "on", pointsPerQar: int(fd, "pointsPerQar", 1, 100, 1), rewardPoints: int(fd, "rewardPoints", 10, 100000, 100), rewardValue: rewardValue!,
  } }).where(eq(restaurants.id, rid));
  back(rid, { ok: "Loyalty settings saved." });
}

export async function addPromoAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const code = cleanCode(fd.get("code"));
  const kind = str(fd, "kind") === "amount" ? "amount" : "pct";
  const value = kind === "pct" ? int(fd, "value", 1, 100, 0) : parseMoney(str(fd, "value", 12)) ?? 0;
  if (code.length < 3) back(rid, { error: "Promo codes need at least 3 letters or numbers." });
  if (!value) back(rid, { error: kind === "pct" ? "Enter a percentage between 1 and 100." : "Enter an amount off, e.g. 15.00." });
  const maxUses = str(fd, "maxUses") ? int(fd, "maxUses", 1, 1_000_000, 1) : null;
  const [ex] = await db.select({ id: promos.id }).from(promos).where(and(eq(promos.restaurantId, rid), eq(promos.code, code)));
  if (ex) back(rid, { error: `There's already a promo called ${code}.` });
  await db.insert(promos).values({ restaurantId: rid, code, kind, value, minSpend: parseMoney(str(fd, "minSpend", 12)) ?? 0, maxUses, startsOn: day(str(fd, "startsOn", 10)), endsOn: day(str(fd, "endsOn", 10)) });
  back(rid, { ok: `Promo ${code} created.` });
}

export async function togglePromoAction(rid: string, id: string) {
  await requireOwnedRestaurant(rid);
  await db.update(promos).set({ active: not(promos.active) }).where(and(eq(promos.id, id), eq(promos.restaurantId, rid)));
  back(rid, { ok: "Promo updated." });
}
export async function deletePromoAction(rid: string, id: string) {
  await requireOwnedRestaurant(rid);
  await db.delete(promos).where(and(eq(promos.id, id), eq(promos.restaurantId, rid)));
  back(rid, { ok: "Promo deleted." });
}

export async function addRuleAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const name = str(fd, "name", 40) || "Happy hour";
  const pctOff = int(fd, "pctOff", 1, 90, 0);
  const fromTime = time(fd, "fromTime"), toTime = time(fd, "toTime");
  const days = fd.getAll("days").map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  if (!pctOff || !fromTime || !toTime || fromTime === toTime) back(rid, { error: "Enter a percentage off and a start and end time." });
  if (!days.length) back(rid, { error: "Pick at least one day." });
  const own = (await db.select({ id: menuCategories.id }).from(menuCategories).where(eq(menuCategories.restaurantId, rid))).map((c) => c.id);
  const categoryIds = fd.getAll("categoryIds").map(String).filter((c) => own.includes(c));
  await db.insert(priceRules).values({ restaurantId: rid, name, pctOff, days, fromTime: fromTime!, toTime: toTime!, categoryIds });
  back(rid, { ok: `${name} added.` });
}
export async function toggleRuleAction(rid: string, id: string) {
  await requireOwnedRestaurant(rid);
  await db.update(priceRules).set({ active: not(priceRules.active) }).where(and(eq(priceRules.id, id), eq(priceRules.restaurantId, rid)));
  back(rid, { ok: "Offer updated." });
}
export async function deleteRuleAction(rid: string, id: string) {
  await requireOwnedRestaurant(rid);
  await db.delete(priceRules).where(and(eq(priceRules.id, id), eq(priceRules.restaurantId, rid)));
  back(rid, { ok: "Offer deleted." });
}
