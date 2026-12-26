"use server";
import { and, asc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  db, restaurants, menuCategories, menuItems, modifierGroups, modifierOptions, recipeLines, diningTables, codes, staff, inventoryItems, stockMoves, expenses,
} from "@/db";
import { requireUser } from "@/lib/codes";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { addTables, createRestaurant, restaurantLimitError, seedDemoMenu } from "@/lib/restaurant/setup";
import { hashPin, validPin } from "@/lib/restaurant/staff-auth";
import { parseMoney, pctToBps } from "@/lib/restaurant/money";
import { DIET_TAGS, EXPENSE_CATEGORIES, UNITS } from "@/lib/restaurant/constants";
import { businessDate } from "@/lib/restaurant/time";

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const opt = (fd: FormData, k: string, max = 200) => str(fd, k, max) || null;
const num = (fd: FormData, k: string, d = 0) => { const v = Number(fd.get(k)); return Number.isFinite(v) ? v : d; };
const on = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const time = (fd: FormData, k: string) => { const v = str(fd, k, 5); return /^\d{2}:\d{2}$/.test(v) ? v : null; };
const isId = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

function back(path: string, msg?: { ok?: string; error?: string }): never {
  revalidatePath(path);
  const q = msg?.error ? `?error=${encodeURIComponent(msg.error)}` : msg?.ok ? `?ok=${encodeURIComponent(msg.ok)}` : "";
  redirect(path + q);
}
const base = (rid: string) => `/dashboard/restaurants/${rid}`;
const IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
function image(fd: FormData, k: string, max = 350_000) {
  const v = String(fd.get(k) ?? "");
  if (v === "remove") return "";
  if (!v) return undefined;
  return IMG.test(v) && v.length <= max ? v : undefined;
}

/* ─── Restaurant ─── */

export async function createRestaurantAction(fd: FormData) {
  const u = await requireUser();
  const name = str(fd, "name", 80);
  if (!name) back("/dashboard/restaurants", { error: "Give the restaurant a name." });
  const limit = await restaurantLimitError(u);
  if (limit) back("/dashboard/restaurants", { error: limit });
  const r = await createRestaurant(u, name);
  const tables = Math.min(50, Math.max(0, Math.floor(num(fd, "tables", 6))));
  if (on(fd, "demo")) await seedDemoMenu(r);
  if (tables) await addTables(u, r, Array.from({ length: tables }, (_, i) => `Table ${i + 1}`)).catch(() => null);
  redirect(`${base(r.id)}?ok=${encodeURIComponent("Your restaurant is ready. Open the guest menu to try it.")}`);
}

export async function updateRestaurantAction(rid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const name = str(fd, "name", 80);
  if (!name) back(`${base(rid)}/settings`, { error: "The restaurant needs a name." });
  const color = str(fd, "brandColor", 7);
  const logo = image(fd, "logo");
  const service = pctToBps(str(fd, "servicePct", 6));
  const tax = pctToBps(str(fd, "taxPct", 6));
  if (service < 0 || service > 3000 || tax < 0 || tax > 3000) back(`${base(rid)}/settings`, { error: "Service charge and tax must be between 0% and 30%." });
  await db.update(restaurants).set({
    name, nameAr: opt(fd, "nameAr", 80), tagline: opt(fd, "tagline", 120), taglineAr: opt(fd, "taglineAr", 120),
    brandColor: /^#[0-9a-fA-F]{6}$/.test(color) ? color : r.brandColor,
    address: opt(fd, "address"), phone: opt(fd, "phone", 30), crNumber: opt(fd, "crNumber", 40), taxNumber: opt(fd, "taxNumber", 40),
    serviceBps: service, taxBps: tax, acceptingOrders: on(fd, "acceptingOrders"), guestPay: on(fd, "guestPay"),
    payProvider: ["none", "dev", "skipcash"].includes(str(fd, "payProvider")) ? str(fd, "payProvider") : r.payProvider,
    ...(logo !== undefined ? { logo: logo || null } : {}),
  }).where(eq(restaurants.id, rid));
  back(`${base(rid)}/settings`, { ok: "Saved." });
}

export async function updateAccountsAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const code = (k: string) => str(fd, k, 20);
  const exp: Record<string, string> = {};
  for (const c of EXPENSE_CATEGORIES) if (code(`exp:${c}`)) exp[c] = code(`exp:${c}`);
  await db.update(restaurants).set({ accountCodes: { sales: code("sales"), service: code("service"), tax: code("tax"), tips: code("tips"), discounts: code("discounts"), cash: code("cash"), bank: code("bank"), card: code("card"), online: code("online"), receivable: code("receivable"), expenses: exp } }).where(eq(restaurants.id, rid));
  back(`${base(rid)}/settings`, { ok: "Account codes saved." });
}

export async function deleteRestaurantAction(rid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  if (str(fd, "confirm") !== r.name) back(`${base(rid)}/settings`, { error: "Type the restaurant's name exactly to delete it." });
  const tableCodes = await db.select({ id: diningTables.codeId }).from(diningTables).where(eq(diningTables.restaurantId, rid));
  for (const t of tableCodes) if (t.id) await db.update(codes).set({ status: "deleted", deletedAt: new Date(), data: {}, design: {}, name: "deleted" }).where(eq(codes.id, t.id));
  await db.delete(restaurants).where(eq(restaurants.id, rid));
  redirect("/dashboard/restaurants?ok=" + encodeURIComponent("Restaurant deleted."));
}

export async function loadDemoMenuAction(rid: string) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  await seedDemoMenu(r);
  back(`${base(rid)}/menu`, { ok: "Sample menu added." });
}

/* ─── Menu ─── */

export async function addCategoryAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const name = str(fd, "name", 60);
  if (!name) back(`${base(rid)}/menu`, { error: "Name the section." });
  const [{ n }] = await db.select({ n: sql<number>`coalesce(max(${menuCategories.sortOrder}), -1)::int` }).from(menuCategories).where(eq(menuCategories.restaurantId, rid));
  await db.insert(menuCategories).values({ restaurantId: rid, name, nameAr: opt(fd, "nameAr", 60), sortOrder: n + 1 });
  back(`${base(rid)}/menu`);
}

export async function updateCategoryAction(rid: string, cid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const name = str(fd, "name", 60);
  if (!name) back(`${base(rid)}/menu`, { error: "A section needs a name." });
  await db.update(menuCategories).set({ name, nameAr: opt(fd, "nameAr", 60), availableFrom: time(fd, "from"), availableTo: time(fd, "to"), active: on(fd, "active") })
    .where(and(eq(menuCategories.id, cid), eq(menuCategories.restaurantId, rid)));
  back(`${base(rid)}/menu`, { ok: "Section saved." });
}

export async function moveCategoryAction(rid: string, cid: string, dir: "up" | "down") {
  await requireOwnedRestaurant(rid);
  const list = await db.select().from(menuCategories).where(eq(menuCategories.restaurantId, rid)).orderBy(asc(menuCategories.sortOrder), asc(menuCategories.name));
  const i = list.findIndex((c) => c.id === cid);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i >= 0 && j >= 0 && j < list.length) {
    [list[i], list[j]] = [list[j], list[i]];
    for (const [k, c] of list.entries()) await db.update(menuCategories).set({ sortOrder: k }).where(eq(menuCategories.id, c.id));
  }
  back(`${base(rid)}/menu`);
}

export async function deleteCategoryAction(rid: string, cid: string) {
  await requireOwnedRestaurant(rid);
  await db.delete(menuCategories).where(and(eq(menuCategories.id, cid), eq(menuCategories.restaurantId, rid)));
  back(`${base(rid)}/menu`, { ok: "Section deleted." });
}

export async function addItemAction(rid: string, cid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const name = str(fd, "name", 80);
  const price = parseMoney(str(fd, "price", 12));
  if (!name || price === null) back(`${base(rid)}/menu`, { error: "Enter a dish name and a price like 32 or 32.50." });
  const [cat] = await db.select().from(menuCategories).where(and(eq(menuCategories.id, cid), eq(menuCategories.restaurantId, rid)));
  if (!cat) back(`${base(rid)}/menu`, { error: "Section not found." });
  const [{ n }] = await db.select({ n: sql<number>`coalesce(max(${menuItems.sortOrder}), -1)::int` }).from(menuItems).where(eq(menuItems.categoryId, cid));
  const [it] = await db.insert(menuItems).values({ restaurantId: rid, categoryId: cid, name, price: price!, sortOrder: n + 1, tags: [] }).returning();
  if (on(fd, "edit")) redirect(`${base(rid)}/menu/${it.id}`);
  back(`${base(rid)}/menu`);
}

export async function updateItemAction(rid: string, iid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/menu/${iid}`;
  const name = str(fd, "name", 80);
  const price = parseMoney(str(fd, "price", 12));
  if (!name || price === null) back(path, { error: "Enter a name and a price like 32 or 32.50." });
  const cid = str(fd, "categoryId", 40);
  const [cat] = isId(cid) ? await db.select().from(menuCategories).where(and(eq(menuCategories.id, cid), eq(menuCategories.restaurantId, rid))) : [];
  const img = image(fd, "image", 450_000);
  const cal = Math.floor(num(fd, "calories", -1));
  await db.update(menuItems).set({
    name, nameAr: opt(fd, "nameAr", 80), description: opt(fd, "description", 400), descriptionAr: opt(fd, "descriptionAr", 400), price: price!,
    tags: DIET_TAGS.filter((t) => on(fd, `tag:${t}`)), calories: cal > 0 ? cal : null,
    soldOut: on(fd, "soldOut"), featured: on(fd, "featured"), active: on(fd, "active"),
    ...(cat ? { categoryId: cat.id } : {}), ...(img !== undefined ? { image: img || null } : {}),
  }).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  back(path, { ok: "Dish saved." });
}

export async function toggleSoldOutAction(rid: string, iid: string) {
  await requireOwnedRestaurant(rid);
  await db.update(menuItems).set({ soldOut: sql`not ${menuItems.soldOut}` }).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  back(`${base(rid)}/menu`);
}

export async function moveItemAction(rid: string, iid: string, dir: "up" | "down") {
  await requireOwnedRestaurant(rid);
  const [it] = await db.select().from(menuItems).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  if (it) {
    const list = await db.select().from(menuItems).where(eq(menuItems.categoryId, it.categoryId)).orderBy(asc(menuItems.sortOrder), asc(menuItems.name));
    const i = list.findIndex((x) => x.id === iid);
    const j = dir === "up" ? i - 1 : i + 1;
    if (j >= 0 && j < list.length) {
      [list[i], list[j]] = [list[j], list[i]];
      for (const [k, x] of list.entries()) await db.update(menuItems).set({ sortOrder: k }).where(eq(menuItems.id, x.id));
    }
  }
  back(`${base(rid)}/menu`);
}

export async function deleteItemAction(rid: string, iid: string) {
  await requireOwnedRestaurant(rid);
  await db.delete(menuItems).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  back(`${base(rid)}/menu`, { ok: "Dish deleted." });
}

async function ownItem(rid: string, iid: string) {
  const [it] = await db.select().from(menuItems).where(and(eq(menuItems.id, iid), eq(menuItems.restaurantId, rid)));
  if (!it) back(`${base(rid)}/menu`, { error: "Dish not found." });
  return it;
}

export async function addGroupAction(rid: string, iid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  const name = str(fd, "name", 60);
  const path = `${base(rid)}/menu/${iid}`;
  if (!name) back(path, { error: "Name the choice, e.g. Size or Extras." });
  const min = Math.max(0, Math.floor(num(fd, "min", 0)));
  const max = Math.max(1, Math.floor(num(fd, "max", 1)));
  if (min > max) back(path, { error: "The minimum can't be more than the maximum." });
  await db.insert(modifierGroups).values({ itemId: iid, name, nameAr: opt(fd, "nameAr", 60), minSelect: min, maxSelect: max });
  back(path);
}

export async function deleteGroupAction(rid: string, iid: string, gid: string) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  await db.delete(modifierGroups).where(and(eq(modifierGroups.id, gid), eq(modifierGroups.itemId, iid)));
  back(`${base(rid)}/menu/${iid}`);
}

export async function addOptionAction(rid: string, iid: string, gid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  const path = `${base(rid)}/menu/${iid}`;
  const [g] = await db.select().from(modifierGroups).where(and(eq(modifierGroups.id, gid), eq(modifierGroups.itemId, iid)));
  const name = str(fd, "name", 60);
  const price = parseMoney(str(fd, "price", 12) || "0");
  if (!g || !name || price === null) back(path, { error: "Enter an option name and an extra price (0 if free)." });
  const [{ n }] = await db.select({ n: sql<number>`coalesce(max(${modifierOptions.sortOrder}), -1)::int` }).from(modifierOptions).where(eq(modifierOptions.groupId, gid));
  await db.insert(modifierOptions).values({ groupId: gid, name, nameAr: opt(fd, "nameAr", 60), price: price!, sortOrder: n + 1 });
  back(path);
}

export async function deleteOptionAction(rid: string, iid: string, oid: string) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  const [o] = await db.select({ id: modifierOptions.id }).from(modifierOptions).innerJoin(modifierGroups, eq(modifierOptions.groupId, modifierGroups.id))
    .where(and(eq(modifierOptions.id, oid), eq(modifierGroups.itemId, iid)));
  if (o) await db.delete(modifierOptions).where(eq(modifierOptions.id, oid));
  back(`${base(rid)}/menu/${iid}`);
}

export async function setRecipeLineAction(rid: string, iid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  const path = `${base(rid)}/menu/${iid}`;
  const inv = str(fd, "inventoryItemId", 40);
  const qty = num(fd, "qty", 0);
  const [ing] = isId(inv) ? await db.select().from(inventoryItems).where(and(eq(inventoryItems.id, inv), eq(inventoryItems.restaurantId, rid))) : [];
  if (!ing || qty <= 0) back(path, { error: "Pick an ingredient and how much one portion uses." });
  await db.insert(recipeLines).values({ menuItemId: iid, inventoryItemId: ing.id, qty }).onConflictDoUpdate({ target: [recipeLines.menuItemId, recipeLines.inventoryItemId], set: { qty } });
  back(path);
}

export async function deleteRecipeLineAction(rid: string, iid: string, lid: string) {
  await requireOwnedRestaurant(rid);
  await ownItem(rid, iid);
  await db.delete(recipeLines).where(and(eq(recipeLines.id, lid), eq(recipeLines.menuItemId, iid)));
  back(`${base(rid)}/menu/${iid}`);
}

/* ─── Tables ─── */

export async function addTablesAction(rid: string, fd: FormData) {
  const { user: u, restaurant: r } = await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/tables`;
  const count = Math.min(50, Math.max(1, Math.floor(num(fd, "count", 1))));
  const prefix = str(fd, "prefix", 30) || "Table";
  const start = Math.max(1, Math.floor(num(fd, "start", 1)));
  const area = str(fd, "area", 30) || "Main";
  const seats = Math.min(30, Math.max(1, Math.floor(num(fd, "seats", 4))));
  try {
    const res = await addTables(u, r, Array.from({ length: count }, (_, i) => `${prefix} ${start + i}`), area, seats);
    back(path, res.skipped ? { error: `Added ${res.added}. ${res.skipped} didn't fit your plan's table limit.` } : { ok: `Added ${res.added} table${res.added === 1 ? "" : "s"}, each with its own QR code.` });
  } catch (e) {
    if (e instanceof Error && !("digest" in e)) back(path, { error: e.message });
    throw e;
  }
}

export async function updateTableAction(rid: string, tid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const label = str(fd, "label", 30);
  if (!label) back(`${base(rid)}/tables`, { error: "A table needs a name." });
  const [t] = await db.update(diningTables).set({ label, area: str(fd, "area", 30) || "Main", seats: Math.min(30, Math.max(1, Math.floor(num(fd, "seats", 4)))) })
    .where(and(eq(diningTables.id, tid), eq(diningTables.restaurantId, rid))).returning();
  if (t?.codeId) await db.update(codes).set({ name: `${r.name} · ${label}`, data: { path: `/m/${r.slug}/t/${t.token}`, label: `${label} · ${r.name}` }, updatedAt: new Date() }).where(eq(codes.id, t.codeId));
  back(`${base(rid)}/tables`, { ok: "Table saved." });
}

export async function removeTableAction(rid: string, tid: string) {
  await requireOwnedRestaurant(rid);
  const [t] = await db.update(diningTables).set({ active: false }).where(and(eq(diningTables.id, tid), eq(diningTables.restaurantId, rid))).returning();
  if (t?.codeId) await db.update(codes).set({ status: "paused", updatedAt: new Date() }).where(eq(codes.id, t.codeId));
  back(`${base(rid)}/tables`, { ok: "Table removed. Its QR code is paused, so old stickers show a 'switched off' page." });
}

/* ─── Staff ─── */

export async function addStaffAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/staff`;
  const name = str(fd, "name", 40);
  const role = str(fd, "role") as "manager" | "cashier" | "waiter" | "kitchen";
  const pin = str(fd, "pin", 6);
  if (!name || !["manager", "cashier", "waiter", "kitchen"].includes(role)) back(path, { error: "Enter a name and pick a role." });
  if (!validPin(pin)) back(path, { error: "The PIN must be 4 to 6 digits." });
  await db.insert(staff).values({ restaurantId: rid, name, role, pinHash: await hashPin(pin) });
  back(path, { ok: `${name} can now sign in with their PIN.` });
}

export async function updateStaffAction(rid: string, sid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/staff`;
  const role = str(fd, "role") as "manager" | "cashier" | "waiter" | "kitchen";
  const pin = str(fd, "pin", 6);
  if (pin && !validPin(pin)) back(path, { error: "The PIN must be 4 to 6 digits." });
  await db.update(staff).set({
    ...(["manager", "cashier", "waiter", "kitchen"].includes(role) ? { role } : {}), active: on(fd, "active"), ...(pin ? { pinHash: await hashPin(pin) } : {}),
  }).where(and(eq(staff.id, sid), eq(staff.restaurantId, rid)));
  back(path, { ok: "Saved." });
}

/* ─── Stock ─── */

export async function addIngredientAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/inventory`;
  const name = str(fd, "name", 60);
  const unit = str(fd, "unit", 5);
  const unitCost = num(fd, "unitCost", -1);
  if (!name || !(UNITS as readonly string[]).includes(unit) || unitCost < 0) back(path, { error: "Enter a name, a unit and the cost of one unit." });
  await db.insert(inventoryItems).values({ restaurantId: rid, name, unit, unitCost, onHand: Math.max(0, num(fd, "onHand", 0)), reorderLevel: Math.max(0, num(fd, "reorderLevel", 0)) });
  back(path, { ok: `${name} added.` });
}

async function ownIngredient(rid: string, id: string) {
  const [i] = isId(id) ? await db.select().from(inventoryItems).where(and(eq(inventoryItems.id, id), eq(inventoryItems.restaurantId, rid))) : [];
  if (!i) back(`${base(rid)}/inventory`, { error: "Ingredient not found." });
  return i;
}

export async function updateIngredientAction(rid: string, id: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  await ownIngredient(rid, id);
  const unitCost = num(fd, "unitCost", -1);
  await db.update(inventoryItems).set({ name: str(fd, "name", 60) || undefined, ...(unitCost >= 0 ? { unitCost } : {}), reorderLevel: Math.max(0, num(fd, "reorderLevel", 0)), active: on(fd, "active") })
    .where(eq(inventoryItems.id, id));
  back(`${base(rid)}/inventory`, { ok: "Saved." });
}

/** purchase: adds stock, moves the average unit cost, and (optionally) books the expense. waste / count: adjust stock. */
export async function stockMoveAction(rid: string, fd: FormData) {
  const { restaurant: r } = await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/inventory`;
  const ing = await ownIngredient(rid, str(fd, "inventoryItemId", 40));
  const kind = str(fd, "kind");
  const qty = num(fd, "qty", NaN);
  if (!Number.isFinite(qty) || qty < 0) back(path, { error: "Enter a quantity." });
  if (kind === "purchase") {
    const paid = parseMoney(str(fd, "paid", 12));
    if (!qty || paid === null) back(path, { error: "Enter how much arrived and what you paid." });
    const totalQty = Math.max(0, ing.onHand) + qty;
    const avg = totalQty > 0 ? (Math.max(0, ing.onHand) * ing.unitCost + paid! / 100) / totalQty : ing.unitCost;
    await db.update(inventoryItems).set({ onHand: sql`${inventoryItems.onHand} + ${qty}`, unitCost: avg }).where(eq(inventoryItems.id, ing.id));
    await db.insert(stockMoves).values({ restaurantId: rid, inventoryItemId: ing.id, qty, reason: "purchase", value: paid!, note: opt(fd, "supplier", 80) });
    if (on(fd, "expense")) await db.insert(expenses).values({ restaurantId: rid, date: businessDate(r.timezone), category: str(fd, "category") || "Food purchases", supplier: opt(fd, "supplier", 80), description: `${qty} ${ing.unit} ${ing.name}`, amount: paid!, method: str(fd, "method") || "cash" });
    back(path, { ok: `Received ${qty} ${ing.unit} of ${ing.name}.` });
  }
  if (kind === "waste") {
    await db.update(inventoryItems).set({ onHand: sql`${inventoryItems.onHand} - ${qty}` }).where(eq(inventoryItems.id, ing.id));
    await db.insert(stockMoves).values({ restaurantId: rid, inventoryItemId: ing.id, qty: -qty, reason: "waste", value: Math.round(qty * ing.unitCost * 100), note: opt(fd, "note", 120) });
    back(path, { ok: `Logged ${qty} ${ing.unit} of ${ing.name} as waste.` });
  }
  if (kind === "count") {
    const diff = qty - ing.onHand;
    await db.update(inventoryItems).set({ onHand: qty }).where(eq(inventoryItems.id, ing.id));
    await db.insert(stockMoves).values({ restaurantId: rid, inventoryItemId: ing.id, qty: diff, reason: "count", value: Math.round(Math.abs(diff) * ing.unitCost * 100), note: "Stock count" });
    back(path, { ok: `${ing.name} counted: ${qty} ${ing.unit} (${diff >= 0 ? "+" : ""}${Math.round(diff * 100) / 100}).` });
  }
  back(path, { error: "Unknown stock action." });
}

/* ─── Expenses ─── */

export async function addExpenseAction(rid: string, fd: FormData) {
  await requireOwnedRestaurant(rid);
  const path = `${base(rid)}/expenses`;
  const amount = parseMoney(str(fd, "amount", 12));
  const date = str(fd, "date", 10);
  const category = str(fd, "category");
  if (!amount || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !(EXPENSE_CATEGORIES as readonly string[]).includes(category)) back(path, { error: "Enter a date, a category and an amount." });
  await db.insert(expenses).values({ restaurantId: rid, date, category, supplier: opt(fd, "supplier", 80), description: opt(fd, "description", 200), amount: amount!, method: str(fd, "method") || "cash", receipt: image(fd, "receipt", 900_000) || null });
  back(path, { ok: "Expense added." });
}

export async function deleteExpenseAction(rid: string, eid: string) {
  await requireOwnedRestaurant(rid);
  await db.delete(expenses).where(and(eq(expenses.id, eid), eq(expenses.restaurantId, rid)));
  back(`${base(rid)}/expenses`, { ok: "Expense deleted." });
}

