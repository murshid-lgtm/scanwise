import "server-only";
import { randomBytes } from "crypto";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  db, restaurants, tabs, orders, orderItems, payments, menuItems, menuCategories, modifierGroups, modifierOptions, recipeLines, inventoryItems, stockMoves, diningTables,
  type Restaurant, type Tab, type OrderMod,
} from "@core/db";
import { computeTotals } from "./money";
import { businessDate, inWindow, localParts } from "./time";
import { sendWaLater, WA_TEXT } from "./whatsapp";
import { extrasOf } from "./extras";
import { menuUrl } from "@core/lib/apps";
import { loyaltyMembers } from "@core/db";

export const lineSchema = z.object({
  itemId: z.string().uuid(),
  qty: z.number().int().min(1).max(50),
  optionIds: z.array(z.string().uuid()).max(30).default([]),
  note: z.string().trim().max(140).optional(),
});
export type LineInput = z.infer<typeof lineSchema>;

export { OrderError } from "./errors";
import { OrderError } from "./errors";
import { activeRules, offerPct, offerName, discounted, promoById, promoAmount, settleOffers } from "./offers";

export const newKey = (n = 18) => randomBytes(n).toString("base64url");

/** Recipe cost of one of each menu item, in minor units. */
export async function recipeCosts(itemIds: string[]) {
  const out = new Map<string, number>();
  if (!itemIds.length) return out;
  const rows = await db.select({ itemId: recipeLines.menuItemId, qty: recipeLines.qty, unitCost: inventoryItems.unitCost })
    .from(recipeLines).innerJoin(inventoryItems, eq(recipeLines.inventoryItemId, inventoryItems.id)).where(inArray(recipeLines.menuItemId, itemIds));
  for (const r of rows) out.set(r.itemId, (out.get(r.itemId) ?? 0) + r.qty * r.unitCost * 100);
  for (const [k, v] of out) out.set(k, Math.round(v));
  return out;
}

/** Re-prices everything from the database; the client's prices are never trusted. */
export async function priceLines(r: Restaurant, lines: LineInput[], byStaff: boolean) {
  if (!lines.length) throw new OrderError("Add something to the order first.");
  const ids = [...new Set(lines.map((l) => l.itemId))];
  const items = await db.select({ item: menuItems, cat: menuCategories }).from(menuItems)
    .innerJoin(menuCategories, eq(menuItems.categoryId, menuCategories.id))
    .where(and(eq(menuItems.restaurantId, r.id), inArray(menuItems.id, ids)));
  const groups = await db.select().from(modifierGroups).where(inArray(modifierGroups.itemId, ids));
  const gids = groups.map((g) => g.id);
  const opts = gids.length ? await db.select().from(modifierOptions).where(inArray(modifierOptions.groupId, gids)) : [];
  const costs = await recipeCosts(ids);
  const rules = await activeRules(r.id);
  const now = localParts(new Date(), r.timezone).time;

  return lines.map((l) => {
    const row = items.find((x) => x.item.id === l.itemId);
    if (!row || !row.item.active || !row.cat.active) throw new OrderError("Something in your order is no longer on the menu. Please refresh.");
    const { item, cat } = row;
    if (item.soldOut) throw new OrderError(`Sorry, ${item.name} is sold out.`);
    if (!byStaff && !inWindow(now, cat.availableFrom, cat.availableTo)) throw new OrderError(`${cat.name} is only served ${cat.availableFrom}–${cat.availableTo}.`);
    const mods: OrderMod[] = [];
    let extra = 0;
    for (const g of groups.filter((x) => x.itemId === item.id)) {
      const chosen = opts.filter((o) => o.groupId === g.id && l.optionIds.includes(o.id));
      if (chosen.length < g.minSelect) throw new OrderError(`Choose ${g.name.toLowerCase()} for ${item.name}.`);
      if (chosen.length > g.maxSelect) throw new OrderError(`Pick at most ${g.maxSelect} for ${g.name.toLowerCase()}.`);
      for (const o of chosen) { mods.push({ group: g.name, name: o.name, nameAr: o.nameAr, price: o.price }); extra += o.price; }
    }
    const known = new Set(opts.filter((o) => groups.some((g) => g.id === o.groupId && g.itemId === item.id)).map((o) => o.id));
    if (l.optionIds.some((id) => !known.has(id))) throw new OrderError("One of the options isn't available any more. Please refresh.");
    const pct = offerPct(rules, cat.id, r.timezone);
    if (pct) mods.unshift({ group: "Offer", name: `${offerName(rules, pct)} −${pct}%`, nameAr: `عرض −${pct}%`, price: discounted(item.price, pct) - item.price });
    return { menuItemId: item.id, name: item.name, nameAr: item.nameAr, unitPrice: discounted(item.price, pct) + extra, qty: l.qty, mods, note: l.note || null, unitCost: costs.get(item.id) ?? 0 };
  });
}

export async function openTabFor(tableId: string) {
  const [t] = await db.select().from(tabs).where(and(eq(tabs.tableId, tableId), eq(tabs.status, "open"))).orderBy(desc(tabs.openedAt)).limit(1);
  return t ?? null;
}

export async function createTab(r: Restaurant, o: { tableId?: string | null; kind?: Tab["kind"]; channel?: string; staffId?: string | null; customerName?: string | null; customerPhone?: string | null; covers?: number | null; deliveryApp?: string | null; externalRef?: string | null }) {
  const [t] = await db.insert(tabs).values({
    deliveryApp: o.deliveryApp ?? null, externalRef: o.externalRef ?? null,
    restaurantId: r.id, tableId: o.tableId ?? null, kind: o.kind ?? (o.tableId ? "dine_in" : "takeaway"), channel: o.channel ?? "qr",
    guestKey: newKey(), openedBy: o.staffId ?? null, customerName: o.customerName ?? null, customerPhone: o.customerPhone ?? null, covers: o.covers ?? null,
  }).returning();
  return t;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function nextOrderNumber(tx: Tx, r: Restaurant) {
  const today = businessDate(r.timezone);
  const [row] = await tx.update(restaurants).set({
    orderSeq: sql`case when ${restaurants.orderSeqDate} = ${today} then ${restaurants.orderSeq} + 1 else 1 end`,
    orderSeqDate: today,
  }).where(eq(restaurants.id, r.id)).returning({ n: restaurants.orderSeq });
  return row.n;
}

/** Moves stock for sold (sign -1) or voided (sign +1) items, by recipe. */
async function moveStock(tx: Tx, rid: string, lines: { menuItemId: string | null; qty: number }[], sign: 1 | -1, note: string) {
  const ids = [...new Set(lines.map((l) => l.menuItemId).filter(Boolean))] as string[];
  if (!ids.length) return;
  const recipe = await tx.select({ itemId: recipeLines.menuItemId, inv: recipeLines.inventoryItemId, qty: recipeLines.qty, unitCost: inventoryItems.unitCost })
    .from(recipeLines).innerJoin(inventoryItems, eq(recipeLines.inventoryItemId, inventoryItems.id)).where(inArray(recipeLines.menuItemId, ids));
  const per = new Map<string, { qty: number; cost: number }>();
  for (const l of lines) for (const rl of recipe.filter((x) => x.itemId === l.menuItemId)) {
    const p = per.get(rl.inv) ?? { qty: 0, cost: rl.unitCost };
    p.qty += rl.qty * l.qty;
    per.set(rl.inv, p);
  }
  for (const [inv, p] of per) {
    const q = sign * p.qty;
    await tx.update(inventoryItems).set({ onHand: sql`${inventoryItems.onHand} + ${q}` }).where(eq(inventoryItems.id, inv));
    await tx.insert(stockMoves).values({ restaurantId: rid, inventoryItemId: inv, qty: q, reason: sign < 0 ? "sale" : "void", value: Math.round(Math.abs(q) * p.cost * 100), note });
  }
}

export async function placeOrder(r: Restaurant, tab: Tab, lines: LineInput[], o: { source: "guest" | "staff" | string; staffId?: string | null; note?: string | null; clientKey?: string | null }) {
  // an offline till replays its queue: the same key means the order is already in
  if (o.clientKey) {
    const [dup] = await db.select().from(orders).where(eq(orders.clientKey, o.clientKey));
    if (dup && dup.restaurantId === r.id) return dup;
    if (dup) throw new OrderError("That order key is already used.");
  }
  if (tab.status !== "open") throw new OrderError("This bill is already closed.");
  const priced = await priceLines(r, lines, o.source !== "guest" && o.source !== "online");
  return db.transaction(async (tx) => {
    const number = await nextOrderNumber(tx, r);
    const [ord] = await tx.insert(orders).values({ restaurantId: r.id, tabId: tab.id, number, source: o.source, staffId: o.staffId ?? null, note: o.note || null, clientKey: o.clientKey || null }).returning();
    await tx.insert(orderItems).values(priced.map((p) => ({ ...p, orderId: ord.id, tabId: tab.id })));
    await moveStock(tx, r.id, priced, -1, `Order #${number}`);
    return ord;
  });
}

export async function voidItem(r: Restaurant, itemId: string, reason: string) {
  return db.transaction(async (tx) => {
    const [it] = await tx.select().from(orderItems).innerJoin(tabs, eq(orderItems.tabId, tabs.id))
      .where(and(eq(orderItems.id, itemId), eq(tabs.restaurantId, r.id)));
    if (!it) throw new OrderError("Item not found.");
    if (it.tab.status !== "open") throw new OrderError("This bill is closed. Refund it instead.");
    if (it.order_item.voided) return;
    await tx.update(orderItems).set({ voided: true, voidReason: reason }).where(eq(orderItems.id, itemId));
    await moveStock(tx, r.id, [{ menuItemId: it.order_item.menuItemId, qty: it.order_item.qty }], 1, `Void: ${reason}`);
  });
}

export async function tabDetail(tabId: string) {
  const [tab] = await db.select().from(tabs).where(eq(tabs.id, tabId));
  if (!tab) return null;
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, tab.restaurantId));
  const table = tab.tableId ? (await db.select().from(diningTables).where(eq(diningTables.id, tab.tableId)))[0] ?? null : null;
  const ords = await db.select().from(orders).where(eq(orders.tabId, tab.id)).orderBy(asc(orders.createdAt));
  const items = await db.select().from(orderItems).where(eq(orderItems.tabId, tab.id));
  const pays = await db.select().from(payments).where(eq(payments.tabId, tab.id)).orderBy(asc(payments.createdAt));
  // a percentage promo follows the bill as more is ordered
  let discount = tab.discount;
  if (tab.promoId && tab.status === "open") {
    const p = await promoById(tab.promoId);
    if (p) discount = promoAmount(p, items.filter((i) => !i.voided).reduce((a, i) => a + i.unitPrice * i.qty, 0));
  }
  const totals = computeTotals(items, { discount, serviceBps: r.serviceBps, taxBps: r.taxBps, serviceWaived: tab.serviceWaived });
  const paid = pays.filter((p) => p.status === "succeeded").reduce((a, p) => a + p.amount, 0);
  const tips = pays.filter((p) => p.status === "succeeded").reduce((a, p) => a + p.tip, 0);
  const shown = tab.status === "closed" && tab.total !== null ? { ...totals, subtotal: tab.subtotal!, service: tab.serviceCharge!, tax: tab.tax!, total: tab.total } : totals;
  return { tab, restaurant: r, table, orders: ords, items, payments: pays, totals: shown, paid, tips, due: Math.max(0, shown.total - paid) };
}
export type TabDetail = NonNullable<Awaited<ReturnType<typeof tabDetail>>>;

/** Freezes totals, gives the bill its invoice number, frees the table. */
export async function closeTab(tabId: string, staffId: string | null, opts: { force?: boolean } = {}) {
  const d = await tabDetail(tabId);
  if (!d) throw new OrderError("Bill not found.");
  if (d.tab.status !== "open") return d.tab;
  if (d.due > 0 && !opts.force) throw new OrderError(`QAR ${(d.due / 100).toFixed(2)} is still unpaid.`);
  const closed = await db.transaction(async (tx) => {
    const isEmpty = d.totals.subtotal === 0 && d.paid === 0;
    let invoiceNo: number | null = null;
    if (!isEmpty) {
      const [row] = await tx.update(restaurants).set({ invoiceSeq: sql`${restaurants.invoiceSeq} + 1` }).where(eq(restaurants.id, d.restaurant.id)).returning({ n: restaurants.invoiceSeq });
      invoiceNo = row.n;
    }
    let [t] = await tx.update(tabs).set({
      status: isEmpty ? "void" : "closed", subtotal: d.totals.subtotal, discount: d.totals.discount, serviceCharge: d.totals.service, tax: d.totals.tax, total: d.totals.total,
      invoiceNo, closedAt: new Date(), closedBy: staffId,
    }).where(and(eq(tabs.id, tabId), eq(tabs.status, "open"))).returning();
    // only the call that actually closed the bill moves points
    if (t && !isEmpty) {
      const earned = await settleOffers(tx, d.restaurant, d.tab, d.totals.net);
      if (earned) [t] = await tx.update(tabs).set({ pointsEarned: earned }).where(eq(tabs.id, tabId)).returning();
    }
    await tx.update(orders).set({ status: "served", updatedAt: new Date() }).where(and(eq(orders.tabId, tabId), inArray(orders.status, ["new", "preparing", "ready"])));
    return t;
  });
  // thank-you message with the points, the receipt and the rating link
  if (closed?.pointsEarned && closed.loyaltyPhone && extrasOf(d.restaurant).waPoints) {
    const [m] = await db.select().from(loyaltyMembers).where(and(eq(loyaltyMembers.restaurantId, d.restaurant.id), eq(loyaltyMembers.phone, closed.loyaltyPhone)));
    sendWaLater(d.restaurant, closed.loyaltyPhone, "points", WA_TEXT.points(d.restaurant, { earned: closed.pointsEarned, total: m?.points ?? closed.pointsEarned, receipt: `${menuUrl()}/receipt/${closed.id}?k=${closed.guestKey}` }));
  }
  return closed;
}

/** After a successful payment: close the bill when it's fully paid. */
export async function settleIfPaid(tabId: string, staffId: string | null = null) {
  const d = await tabDetail(tabId);
  if (d && d.tab.status === "open" && d.totals.total > 0 && d.due === 0) await closeTab(tabId, staffId);
}
