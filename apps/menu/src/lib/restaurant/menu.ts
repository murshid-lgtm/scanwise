import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db, menuCategories, menuItems, modifierGroups, modifierOptions, type MenuCategory, type MenuItem, type ModifierGroup, type ModifierOption } from "@core/db";
import { inWindow, localParts } from "./time";

export type FullGroup = ModifierGroup & { options: ModifierOption[] };
export type FullItem = MenuItem & { groups: FullGroup[] };
export type FullCategory = MenuCategory & { items: FullItem[]; availableNow: boolean };

export async function loadMenu(rid: string, tz: string, opts: { all?: boolean } = {}): Promise<FullCategory[]> {
  const cats = await db.select().from(menuCategories).where(eq(menuCategories.restaurantId, rid)).orderBy(asc(menuCategories.sortOrder), asc(menuCategories.name));
  const items = await db.select().from(menuItems).where(eq(menuItems.restaurantId, rid)).orderBy(asc(menuItems.sortOrder), asc(menuItems.name));
  const ids = items.map((i) => i.id);
  const groups = ids.length ? await db.select().from(modifierGroups).where(inArray(modifierGroups.itemId, ids)).orderBy(asc(modifierGroups.sortOrder)) : [];
  const gids = groups.map((g) => g.id);
  const options = gids.length ? await db.select().from(modifierOptions).where(inArray(modifierOptions.groupId, gids)).orderBy(asc(modifierOptions.sortOrder)) : [];
  const now = localParts(new Date(), tz).time;
  return cats
    .filter((c) => opts.all || c.active)
    .map((c) => ({
      ...c,
      availableNow: inWindow(now, c.availableFrom, c.availableTo),
      items: items
        .filter((i) => i.categoryId === c.id && (opts.all || i.active))
        .map((i) => ({ ...i, groups: groups.filter((g) => g.itemId === i.id).map((g) => ({ ...g, options: options.filter((o) => o.groupId === g.id) })) })),
    }));
}
