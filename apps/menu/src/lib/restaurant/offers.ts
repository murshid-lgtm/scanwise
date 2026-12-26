import "server-only";
import { and, eq, sql } from "drizzle-orm";
import {
  db, tabs, promos, priceRules, loyaltyMembers, loyaltyTxns,
  type Restaurant, type Tab, type PriceRule, type LoyaltySettings, type Promo,
} from "@core/db";
import { businessDate, inWindow, localParts } from "./time";
import { OrderError } from "./errors";

/* ─── Loyalty ─── */

export const LOYALTY_DEFAULTS: LoyaltySettings = { enabled: false, pointsPerQar: 1, rewardPoints: 100, rewardValue: 1000 };
export const loyaltyOf = (r: Pick<Restaurant, "loyalty">): LoyaltySettings => ({ ...LOYALTY_DEFAULTS, ...(r.loyalty ?? {}) });

/** "+974 5555 1234" → "+97455551234". Null when it doesn't look like a phone number. */
export function cleanPhone(v: unknown): string | null {
  const s = String(v ?? "").trim();
  const plus = s.startsWith("+") || s.startsWith("00");
  const digits = s.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 8 || digits.length > 15) return null;
  // local Qatar numbers (8 digits) get the country code, so the same guest matches either way
  return digits.length === 8 && !plus ? `+974${digits}` : `+${digits}`;
}

export async function memberByPhone(rid: string, phone: string) {
  const [m] = await db.select().from(loyaltyMembers).where(and(eq(loyaltyMembers.restaurantId, rid), eq(loyaltyMembers.phone, phone)));
  return m ?? null;
}

/** Points a bill of `net` minor units earns. */
export const pointsFor = (s: LoyaltySettings, net: number) => Math.max(0, Math.floor((net / 100) * s.pointsPerQar));

/* ─── Happy hour ─── */

export async function activeRules(rid: string) {
  return db.select().from(priceRules).where(and(eq(priceRules.restaurantId, rid), eq(priceRules.active, true)));
}

/** Biggest percentage off that applies to a category right now (0 = none). */
export function offerPct(rules: PriceRule[], categoryId: string, tz: string, at = new Date()) {
  const p = localParts(at, tz);
  const day = new Date(`${p.date}T12:00:00Z`).getUTCDay();
  let best = 0;
  for (const r of rules) {
    if (!r.active || !r.days.includes(day) || !inWindow(p.time, r.fromTime, r.toTime)) continue;
    if (r.categoryIds.length && !r.categoryIds.includes(categoryId)) continue;
    best = Math.max(best, Math.min(90, r.pctOff));
  }
  return best;
}
export const offerName = (rules: PriceRule[], pct: number) => rules.find((r) => r.pctOff === pct)?.name || "Happy hour";
export const discounted = (price: number, pct: number) => (pct ? Math.round((price * (100 - pct)) / 100) : price);

/* ─── Promo codes ─── */

export const cleanCode = (v: unknown) => String(v ?? "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);

export function promoProblem(p: Promo | undefined | null, subtotal: number, tz: string): string | null {
  if (!p || !p.active) return "That promo code isn't valid.";
  const today = businessDate(tz);
  if (p.startsOn && today < p.startsOn) return "That promo code isn't active yet.";
  if (p.endsOn && today > p.endsOn) return "That promo code has expired.";
  if (p.maxUses !== null && p.uses >= p.maxUses) return "That promo code has been used up.";
  if (subtotal < p.minSpend) return `This code needs a bill of at least QAR ${(p.minSpend / 100).toFixed(2)}.`;
  return null;
}
export const promoAmount = (p: Pick<Promo, "kind" | "value">, subtotal: number) =>
  Math.min(subtotal, p.kind === "pct" ? Math.round((subtotal * Math.min(100, p.value)) / 100) : p.value);

export async function promoById(id: string | null) {
  if (!id) return null;
  const [p] = await db.select().from(promos).where(eq(promos.id, id));
  return p ?? null;
}

/** One offer per bill: a promo code replaces any other discount on it. */
export async function applyPromo(r: Restaurant, tab: Tab, code: string, subtotal: number) {
  const c = cleanCode(code);
  if (!c) throw new OrderError("Enter a promo code.");
  const [p] = await db.select().from(promos).where(and(eq(promos.restaurantId, r.id), eq(promos.code, c)));
  const problem = promoProblem(p, subtotal, r.timezone);
  if (problem) throw new OrderError(problem);
  await db.update(tabs).set({ promoId: p.id, rewardPoints: 0, discount: promoAmount(p, subtotal), discountReason: `Promo ${p.code}`, serviceWaived: false }).where(eq(tabs.id, tab.id));
  return p;
}

/** Puts a guest's phone on the bill so it earns points when it closes. */
export async function attachMember(r: Restaurant, tab: Tab, rawPhone: unknown, name?: string | null) {
  const phone = cleanPhone(rawPhone);
  if (!phone) throw new OrderError("Enter a valid mobile number.");
  if (!loyaltyOf(r).enabled) throw new OrderError("This restaurant doesn't run a loyalty programme.");
  await db.update(tabs).set({ loyaltyPhone: phone, customerName: tab.customerName ?? (name?.slice(0, 60) || null) }).where(eq(tabs.id, tab.id));
  if (name) await db.insert(loyaltyMembers).values({ restaurantId: r.id, phone, name: name.slice(0, 60) }).onConflictDoNothing();
  return (await memberByPhone(r.id, phone)) ?? { phone, points: 0, name: name ?? null, visits: 0 };
}

/** Staff only: spends the member's points for the reward on this bill. */
export async function redeemReward(r: Restaurant, tab: Tab, subtotal: number) {
  const s = loyaltyOf(r);
  if (!s.enabled) throw new OrderError("Loyalty is switched off.");
  if (!tab.loyaltyPhone) throw new OrderError("Add the guest's mobile number first.");
  const m = await memberByPhone(r.id, tab.loyaltyPhone);
  if (!m || m.points < s.rewardPoints) throw new OrderError(`They need ${s.rewardPoints} points for a reward${m ? ` and have ${m.points}` : ""}.`);
  await db.update(tabs).set({ rewardPoints: s.rewardPoints, promoId: null, discount: Math.min(subtotal, s.rewardValue), discountReason: "Loyalty reward", serviceWaived: false }).where(eq(tabs.id, tab.id));
}

export async function clearOffers(tab: Tab) {
  await db.update(tabs).set({ promoId: null, rewardPoints: 0, discount: 0, discountReason: null }).where(eq(tabs.id, tab.id));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Runs inside closeTab's transaction: count the promo, move loyalty points. */
export async function settleOffers(tx: Tx, r: Restaurant, tab: Tab, net: number) {
  if (tab.promoId) await tx.update(promos).set({ uses: sql`${promos.uses} + 1` }).where(eq(promos.id, tab.promoId));
  const s = loyaltyOf(r);
  if (!s.enabled || !tab.loyaltyPhone) return 0;
  const earned = pointsFor(s, net);
  const [m] = await tx.insert(loyaltyMembers).values({ restaurantId: r.id, phone: tab.loyaltyPhone, name: tab.customerName })
    .onConflictDoUpdate({ target: [loyaltyMembers.restaurantId, loyaltyMembers.phone], set: { lastVisit: new Date() } }).returning();
  const spend = Math.min(tab.rewardPoints, m.points);
  await tx.update(loyaltyMembers).set({
    points: sql`${loyaltyMembers.points} + ${earned - spend}`, visits: sql`${loyaltyMembers.visits} + 1`, spent: sql`${loyaltyMembers.spent} + ${net}`, lastVisit: new Date(),
    name: sql`coalesce(${loyaltyMembers.name}, ${tab.customerName})`,
  }).where(eq(loyaltyMembers.id, m.id));
  if (spend) await tx.insert(loyaltyTxns).values({ memberId: m.id, tabId: tab.id, points: -spend, note: "Reward" });
  if (earned) await tx.insert(loyaltyTxns).values({ memberId: m.id, tabId: tab.id, points: earned, note: "Visit" });
  return earned;
}
