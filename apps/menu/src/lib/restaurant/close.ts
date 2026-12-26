import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, dailyCloses, tabs, type Restaurant } from "@core/db";
import { pendingCloseTotals } from "./reports";
import { businessDate } from "./time";

export async function performClose(r: Restaurant, o: { counted: number; float: number; note: string | null; by: string }) {
  const p = await pendingCloseTotals(r);
  return db.transaction(async (tx) => {
    const [{ n }] = await tx.select({ n: sql<number>`coalesce(max(${dailyCloses.number}),0)::int` }).from(dailyCloses).where(eq(dailyCloses.restaurantId, r.id));
    const [c] = await tx.insert(dailyCloses).values({
      restaurantId: r.id, number: n + 1, businessDate: businessDate(r.timezone), fromAt: p.from, totals: p.totals,
      cashExpected: p.cash, cashCounted: o.counted, floatAmount: o.float, note: o.note, closedBy: o.by,
    }).returning();
    if (p.tabIds.length) await tx.update(tabs).set({ closeId: c.id }).where(and(inArray(tabs.id, p.tabIds), sql`${tabs.closeId} is null`));
    return c;
  });
}
