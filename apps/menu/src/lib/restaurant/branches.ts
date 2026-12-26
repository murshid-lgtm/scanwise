import "server-only";
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db, restaurants, menuCategories, menuItems, modifierGroups, modifierOptions, tabs, orderItems, type Restaurant } from "@core/db";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function copyGroups(tx: Tx, fromItem: string, toItem: string) {
  const groups = await tx.select().from(modifierGroups).where(eq(modifierGroups.itemId, fromItem));
  for (const g of groups) {
    const [ng] = await tx.insert(modifierGroups).values({ itemId: toItem, name: g.name, nameAr: g.nameAr, minSelect: g.minSelect, maxSelect: g.maxSelect, sortOrder: g.sortOrder }).returning();
    const opts = await tx.select().from(modifierOptions).where(eq(modifierOptions.groupId, g.id));
    if (opts.length) await tx.insert(modifierOptions).values(opts.map((o) => ({ groupId: ng.id, name: o.name, nameAr: o.nameAr, price: o.price, sortOrder: o.sortOrder })));
  }
}

/**
 * Makes `branch` follow `main`'s menu. Linked dishes take main's names, photos, descriptions, sections and add-ons;
 * the branch keeps its own prices, sold-out and hidden flags unless `prices` is set. New dishes are added, removed ones hidden.
 */
export async function syncMenu(main: Restaurant, branch: Restaurant, o: { prices: boolean }) {
  if (main.id === branch.id || main.ownerId !== branch.ownerId) throw new Error("Pick another of your restaurants.");
  return db.transaction(async (tx) => {
    const mainCats = await tx.select().from(menuCategories).where(eq(menuCategories.restaurantId, main.id));
    const brCats = await tx.select().from(menuCategories).where(eq(menuCategories.restaurantId, branch.id));
    const catMap = new Map<string, string>();
    for (const c of mainCats) {
      const ex = brCats.find((b) => b.name.trim().toLowerCase() === c.name.trim().toLowerCase());
      if (ex) {
        await tx.update(menuCategories).set({ nameAr: c.nameAr, sortOrder: c.sortOrder, availableFrom: c.availableFrom, availableTo: c.availableTo }).where(eq(menuCategories.id, ex.id));
        catMap.set(c.id, ex.id);
      } else {
        const [n] = await tx.insert(menuCategories).values({ restaurantId: branch.id, name: c.name, nameAr: c.nameAr, sortOrder: c.sortOrder, availableFrom: c.availableFrom, availableTo: c.availableTo, active: c.active }).returning();
        catMap.set(c.id, n.id);
      }
    }
    const mainItems = await tx.select().from(menuItems).where(eq(menuItems.restaurantId, main.id));
    const brItems = await tx.select().from(menuItems).where(eq(menuItems.restaurantId, branch.id));
    let added = 0, updated = 0, hidden = 0;
    for (const m of mainItems) {
      const shared = { name: m.name, nameAr: m.nameAr, description: m.description, descriptionAr: m.descriptionAr, image: m.image, tags: m.tags, calories: m.calories, featured: m.featured, sortOrder: m.sortOrder, categoryId: catMap.get(m.categoryId)! };
      const ex = brItems.find((b) => b.sourceItemId === m.id);
      if (ex) {
        await tx.update(menuItems).set({ ...shared, ...(o.prices ? { price: m.price } : {}) }).where(eq(menuItems.id, ex.id));
        await tx.delete(modifierGroups).where(eq(modifierGroups.itemId, ex.id));
        await copyGroups(tx, m.id, ex.id);
        updated++;
      } else {
        const [n] = await tx.insert(menuItems).values({ ...shared, restaurantId: branch.id, price: m.price, active: m.active, soldOut: false, sourceItemId: m.id }).returning();
        await copyGroups(tx, m.id, n.id);
        added++;
      }
    }
    const gone = brItems.filter((b) => b.sourceItemId && !mainItems.some((m) => m.id === b.sourceItemId) && b.active);
    if (gone.length) { await tx.update(menuItems).set({ active: false }).where(inArray(menuItems.id, gone.map((g) => g.id))); hidden = gone.length; }
    await tx.update(restaurants).set({ menuSourceId: main.id }).where(eq(restaurants.id, branch.id));
    return { added, updated, hidden };
  });
}

/** Sales for every restaurant of one owner, for the group report. */
export async function groupReport(ownerId: string, days: number) {
  const list = await db.select().from(restaurants).where(eq(restaurants.ownerId, ownerId));
  if (!list.length) return { rows: [], top: [], totals: { net: 0, bills: 0 }, prev: { net: 0, bills: 0 } };
  const now = new Date(), from = new Date(now.getTime() - days * 86_400_000), prevFrom = new Date(now.getTime() - 2 * days * 86_400_000);
  const ids = list.map((r) => r.id);
  const per = (a: Date, b: Date) => db.select({ rid: tabs.restaurantId, n: sql<number>`count(*)::int`, net: sql<number>`coalesce(sum(${tabs.subtotal} - ${tabs.discount}),0)::int`, total: sql<number>`coalesce(sum(${tabs.total}),0)::int`, online: sql<number>`count(*) filter (where ${tabs.channel} = 'online')::int` })
    .from(tabs).where(and(inArray(tabs.restaurantId, ids), eq(tabs.status, "closed"), gte(tabs.closedAt, a), lt(tabs.closedAt, b))).groupBy(tabs.restaurantId);
  const [cur, prev] = await Promise.all([per(from, now), per(prevFrom, from)]);
  const top = await db.select({ name: orderItems.name, qty: sql<number>`sum(${orderItems.qty})::int`, revenue: sql<number>`sum(${orderItems.qty} * ${orderItems.unitPrice})::int`, branches: sql<number>`count(distinct ${tabs.restaurantId})::int` })
    .from(orderItems).innerJoin(tabs, eq(orderItems.tabId, tabs.id))
    .where(and(inArray(tabs.restaurantId, ids), eq(tabs.status, "closed"), gte(tabs.closedAt, from), eq(orderItems.voided, false), sql`${orderItems.menuItemId} is not null`))
    .groupBy(orderItems.name).orderBy(sql`3 desc`).limit(10);
  const rows = list.map((r) => {
    const c = cur.find((x) => x.rid === r.id), p = prev.find((x) => x.rid === r.id);
    return { r, bills: c?.n ?? 0, net: c?.net ?? 0, avg: c?.n ? Math.round(c.total / c.n) : 0, online: c?.online ?? 0, prevNet: p?.net ?? 0, source: list.find((x) => x.id === r.menuSourceId)?.name ?? null };
  }).sort((a, b) => b.net - a.net);
  return { rows, top, totals: { net: rows.reduce((a, x) => a + x.net, 0), bills: rows.reduce((a, x) => a + x.bills, 0) }, prev: { net: prev.reduce((a, x) => a + x.net, 0), bills: prev.reduce((a, x) => a + x.n, 0) } };
}
