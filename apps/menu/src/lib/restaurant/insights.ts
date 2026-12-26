import "server-only";
import { and, eq, gte, lt, inArray, sql } from "drizzle-orm";
import { db, tabs, orderItems, orders, menuItems, inventoryItems, stockMoves, type Restaurant } from "@core/db";

export type Quadrant = "star" | "plowhorse" | "puzzle" | "dog";
export const QUADRANT: Record<Quadrant, { label: string; hint: string; tip: string }> = {
  star: { label: "Stars", hint: "Popular and profitable", tip: "Keep them exactly as they are, put them at the top of the menu and give them the best photos." },
  plowhorse: { label: "Workhorses", hint: "Popular, thin margin", tip: "Guests love these. Nudge the price up a little, or trim the portion or a costly ingredient." },
  puzzle: { label: "Hidden gems", hint: "Profitable, rarely ordered", tip: "Make them easier to find: mark them as Popular, add a photo, or have staff recommend them." },
  dog: { label: "Rethink", hint: "Rarely ordered, thin margin", tip: "Consider dropping them or reworking the recipe. Fewer dishes also means faster service." },
};

const DAY = 86_400_000;

/** Everything the Insights page shows, from the last `days` days (compared with the period before). */
export async function insights(r: Restaurant, days = 30) {
  const tz = r.timezone;
  const now = new Date();
  const from = new Date(now.getTime() - days * DAY), prevFrom = new Date(now.getTime() - 2 * days * DAY);
  const closedIn = (a: Date, b: Date) => and(eq(tabs.restaurantId, r.id), eq(tabs.status, "closed"), gte(tabs.closedAt, a), lt(tabs.closedAt, b));

  const period = async (a: Date, b: Date) => {
    const [x] = await db.select({ n: sql<number>`count(*)::int`, net: sql<number>`coalesce(sum(${tabs.subtotal} - ${tabs.discount}),0)::int`, total: sql<number>`coalesce(sum(${tabs.total}),0)::int`, online: sql<number>`count(*) filter (where ${tabs.channel} = 'online')::int`, qr: sql<number>`count(*) filter (where ${tabs.channel} = 'qr')::int` }).from(tabs).where(closedIn(a, b));
    return { ...x, avg: x.n ? Math.round(x.total / x.n) : 0 };
  };
  const [cur, prev] = await Promise.all([period(from, now), period(prevFrom, from)]);

  // menu engineering
  const sold = await db.select({
    id: orderItems.menuItemId, name: orderItems.name, qty: sql<number>`sum(${orderItems.qty})::int`,
    revenue: sql<number>`sum(${orderItems.qty} * ${orderItems.unitPrice})::int`, cost: sql<number>`sum(${orderItems.qty} * ${orderItems.unitCost})::int`,
  }).from(orderItems).where(and(inArray(orderItems.tabId, db.select({ id: tabs.id }).from(tabs).where(closedIn(from, now))), eq(orderItems.voided, false), sql`${orderItems.menuItemId} is not null`))
    .groupBy(orderItems.menuItemId, orderItems.name);
  const prevSold = await db.select({ id: orderItems.menuItemId, qty: sql<number>`sum(${orderItems.qty})::int` }).from(orderItems)
    .where(and(inArray(orderItems.tabId, db.select({ id: tabs.id }).from(tabs).where(closedIn(prevFrom, from))), eq(orderItems.voided, false))).groupBy(orderItems.menuItemId);

  const totalQty = sold.reduce((a, s) => a + s.qty, 0);
  const hasCosts = sold.some((s) => s.cost > 0);
  const margin = (s: (typeof sold)[number]) => (s.revenue - s.cost) / Math.max(1, s.qty);
  const avgMargin = totalQty ? sold.reduce((a, s) => a + (s.revenue - s.cost), 0) / totalQty : 0;
  const popLine = sold.length ? (1 / sold.length) * 0.7 : 0;
  const items = sold.map((s) => {
    const mix = totalQty ? s.qty / totalQty : 0;
    const m = margin(s);
    const popular = mix >= popLine, rich = m >= avgMargin;
    const q: Quadrant = popular && rich ? "star" : popular ? "plowhorse" : rich ? "puzzle" : "dog";
    const before = prevSold.find((p) => p.id === s.id)?.qty ?? 0;
    return { ...s, mix, margin: Math.round(m), marginPct: s.revenue ? ((s.revenue - s.cost) / s.revenue) * 100 : 0, quadrant: q, change: before ? (s.qty - before) / before : null };
  }).sort((a, b) => b.revenue - a.revenue);

  const menu = await db.select({ id: menuItems.id, name: menuItems.name, price: menuItems.price }).from(menuItems).where(and(eq(menuItems.restaurantId, r.id), eq(menuItems.active, true)));
  const unsold = menu.filter((m) => !sold.some((s) => s.id === m.id));

  // busy times: orders by weekday × hour, local time
  const heat = await db.select({
    dow: sql<number>`extract(dow from ${orders.createdAt} at time zone ${tz})::int`, h: sql<number>`extract(hour from ${orders.createdAt} at time zone ${tz})::int`, n: sql<number>`count(*)::int`,
  }).from(orders).where(and(eq(orders.restaurantId, r.id), gte(orders.createdAt, from), sql`${orders.status} <> 'cancelled'`)).groupBy(sql`1`, sql`2`);

  // kitchen speed: new → ready (updatedAt is when it last moved), minutes
  const [speed] = await db.select({ mins: sql<number>`coalesce(percentile_cont(0.5) within group (order by extract(epoch from ${orders.updatedAt} - ${orders.createdAt}) / 60), 0)::float` })
    .from(orders).where(and(eq(orders.restaurantId, r.id), gte(orders.createdAt, from), inArray(orders.status, ["ready", "served"]), sql`${orders.updatedAt} - ${orders.createdAt} < interval '3 hours'`));

  // stock: what's low, and how many days the rest will last at the recent pace
  const stock = await db.select().from(inventoryItems).where(and(eq(inventoryItems.restaurantId, r.id), eq(inventoryItems.active, true)));
  const usage = await db.select({ id: stockMoves.inventoryItemId, used: sql<number>`coalesce(-sum(${stockMoves.qty}),0)::float` }).from(stockMoves)
    .where(and(eq(stockMoves.restaurantId, r.id), eq(stockMoves.reason, "sale"), gte(stockMoves.createdAt, new Date(now.getTime() - 14 * DAY)))).groupBy(stockMoves.inventoryItemId);
  const stockRows = stock.map((s) => {
    const perDay = (usage.find((u) => u.id === s.id)?.used ?? 0) / 14;
    return { ...s, perDay, daysLeft: perDay > 0 ? s.onHand / perDay : null, low: s.onHand <= s.reorderLevel };
  }).filter((s) => s.low || (s.daysLeft !== null && s.daysLeft < 4)).sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

  return { days, cur, prev, items, hasCosts, unsold, heat, speed: speed?.mins ?? 0, stock: stockRows };
}
export type Insights = Awaited<ReturnType<typeof insights>>;

/** Plain-language suggestions from the numbers. */
export function suggestions(x: Insights, fmtMoney: (v: number) => string) {
  const out: { title: string; body: string; href?: string }[] = [];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  if (x.heat.length) {
    const top = [...x.heat].sort((a, b) => b.n - a.n)[0];
    out.push({ title: `Busiest: ${DAYS[top.dow]}s around ${String(top.h).padStart(2, "0")}:00`, body: "Put your strongest team on then, and prep the best sellers before the rush." });
    const open = x.heat.filter((c) => c.h >= 13 && c.h <= 18 && c.dow >= 0 && c.dow <= 4);
    const quiet = [...open].sort((a, b) => a.n - b.n)[0];
    if (quiet) out.push({ title: `Quiet: ${DAYS[quiet.dow]} afternoons`, body: "A happy hour on drinks or desserts can fill these hours. Set one up under Offers.", href: "offers" });
  }
  const gem = x.items.find((i) => i.quadrant === "puzzle");
  if (gem) out.push({ title: `Push ${gem.name}`, body: `It earns well (${fmtMoney(gem.margin)} a plate) but few people order it. Mark it as Popular and add a photo.`, href: "menu" });
  const horse = x.items.find((i) => i.quadrant === "plowhorse");
  if (horse && x.hasCosts) out.push({ title: `Review the price of ${horse.name}`, body: `It's one of your most ordered dishes but keeps only ${horse.marginPct.toFixed(0)}% after ingredients. A small price rise won't change demand much.`, href: "menu" });
  if (x.unsold.length) out.push({ title: `${x.unsold.length} dish${x.unsold.length > 1 ? "es" : ""} not ordered in ${x.days} days`, body: `${x.unsold.slice(0, 4).map((u) => u.name).join(", ")}${x.unsold.length > 4 ? "…" : ""}. Rework, promote or remove them.`, href: "menu" });
  if (!x.hasCosts && x.items.length) out.push({ title: "Add recipes to see real margins", body: "Link ingredients to dishes under Menu → a dish → Recipe, and these insights will show profit per plate.", href: "menu" });
  if (x.stock.length) out.push({ title: `${x.stock.length} ingredient${x.stock.length > 1 ? "s" : ""} running low`, body: x.stock.slice(0, 3).map((s) => s.name).join(", ") + " — order before the weekend.", href: "inventory" });
  if (x.cur.n && x.cur.online / x.cur.n < 0.05) out.push({ title: "Take orders online", body: "Share your own ordering page on Instagram and Google Maps. No commission on those orders.", href: "online" });
  return out;
}
