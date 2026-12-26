import "server-only";
import { and, count, eq } from "drizzle-orm";
import { db, restaurants, diningTables, codes, menuCategories, menuItems, modifierGroups, modifierOptions, inventoryItems, recipeLines, type Restaurant, type User } from "@/db";
import { newSlug } from "@/lib/codes";
import { DEFAULT_DESIGN } from "@/lib/qr/render";
import { PLANS, type PlanId } from "@/lib/plans";
import { newKey } from "./ordering";

const plan = (u: { plan: PlanId }) => PLANS[u.plan] ?? PLANS.free;

export async function restaurantLimitError(u: User) {
  const [{ n }] = await db.select({ n: count() }).from(restaurants).where(eq(restaurants.ownerId, u.id));
  return n >= plan(u).restaurants ? `Your ${plan(u).name} plan includes ${plan(u).restaurants} restaurant${plan(u).restaurants > 1 ? "s" : ""}. Upgrade to add another.` : null;
}

export async function createRestaurant(u: User, name: string) {
  const slug = newSlug().slice(0, 8).toLowerCase();
  const [r] = await db.insert(restaurants).values({ ownerId: u.id, name, slug }).returning();
  return r;
}

export const tablePath = (r: Restaurant, token: string) => `/m/${r.slug}/t/${token}`;

/** Adds tables, each with its own editable ScanWise QR code (type "menu"). */
export async function addTables(u: User, r: Restaurant, labels: string[], area = "Main", seats = 4) {
  const [{ n }] = await db.select({ n: count() }).from(diningTables).where(and(eq(diningTables.restaurantId, r.id), eq(diningTables.active, true)));
  const room = plan(u).tables - n;
  if (room <= 0) throw new Error(`Your ${plan(u).name} plan includes ${plan(u).tables} tables. Upgrade to add more.`);
  const list = labels.slice(0, room);
  const design = { ...DEFAULT_DESIGN, pattern: "soft", corner: "round", frame: "bottom", frameText: "SCAN TO ORDER" };
  for (const [i, label] of list.entries()) {
    const token = newKey(9);
    const [c] = await db.insert(codes).values({
      userId: u.id, name: `${r.name} · ${label}`, type: "menu", dynamic: true, slug: newSlug(),
      data: { path: tablePath(r, token), label: `${label} · ${r.name}` }, design,
    }).returning();
    await db.insert(diningTables).values({ restaurantId: r.id, label, area, seats, token, codeId: c.id, sortOrder: n + i });
  }
  return { added: list.length, skipped: labels.length - list.length };
}

/** A small sample menu so a new restaurant can try the whole flow in a minute. */
export async function seedDemoMenu(r: Restaurant) {
  const cat = async (name: string, nameAr: string, sortOrder: number, from?: string, to?: string) =>
    (await db.insert(menuCategories).values({ restaurantId: r.id, name, nameAr, sortOrder, availableFrom: from ?? null, availableTo: to ?? null }).returning())[0];
  const item = async (categoryId: string, o: { name: string; nameAr: string; description: string; descriptionAr: string; price: number; tags?: string[]; featured?: boolean; calories?: number }, sortOrder: number) =>
    (await db.insert(menuItems).values({ restaurantId: r.id, categoryId, sortOrder, tags: [], ...o }).returning())[0];

  const breakfast = await cat("Breakfast", "الفطور", 0, "07:00", "12:00");
  const mains = await cat("Mains", "الأطباق الرئيسية", 1);
  const drinks = await cat("Drinks", "المشروبات", 2);
  const desserts = await cat("Desserts", "الحلويات", 3);

  await item(breakfast.id, { name: "Shakshuka", nameAr: "شكشوكة", description: "Eggs baked in spiced tomato sauce, served with bread.", descriptionAr: "بيض مطهو في صلصة الطماطم المتبلة، يقدم مع الخبز.", price: 3200, tags: ["vegetarian", "egg", "gluten"], calories: 420 }, 0);
  await item(breakfast.id, { name: "Foul medames", nameAr: "فول مدمس", description: "Slow-cooked fava beans, olive oil, lemon and cumin.", descriptionAr: "فول مطهو ببطء مع زيت الزيتون والليمون والكمون.", price: 2400, tags: ["vegan", "halal"] }, 1);

  const burger = await item(mains.id, { name: "Wagyu burger", nameAr: "برجر واغيو", description: "Wagyu beef, cheddar, caramelised onion, brioche bun.", descriptionAr: "لحم واغيو، جبن شيدر، بصل مكرمل، خبز بريوش.", price: 6500, tags: ["halal", "gluten", "dairy"], featured: true, calories: 780 }, 0);
  const machboos = await item(mains.id, { name: "Chicken machboos", nameAr: "مجبوس دجاج", description: "Spiced rice with slow-cooked chicken, Qatari style.", descriptionAr: "أرز متبل مع دجاج مطهو ببطء على الطريقة القطرية.", price: 5500, tags: ["halal"], featured: true, calories: 690 }, 1);
  await item(mains.id, { name: "Grilled hammour", nameAr: "هامور مشوي", description: "Local hammour, saffron rice, tahini sauce.", descriptionAr: "هامور محلي، أرز بالزعفران، صلصة الطحينة.", price: 8900, tags: ["halal", "seafood", "sesame"] }, 2);
  await item(mains.id, { name: "Falafel bowl", nameAr: "طبق فلافل", description: "Falafel, hummus, salad, pickles and pita.", descriptionAr: "فلافل، حمص، سلطة، مخلل وخبز.", price: 3800, tags: ["vegan", "sesame", "gluten"] }, 3);

  const karak = await item(drinks.id, { name: "Karak tea", nameAr: "شاي كرك", description: "Strong tea with cardamom and evaporated milk.", descriptionAr: "شاي قوي بالهيل والحليب.", price: 800, tags: ["dairy"] }, 0);
  await item(drinks.id, { name: "Fresh lemon mint", nameAr: "ليمون بالنعناع", description: "Blended lemon, mint and ice.", descriptionAr: "ليمون ونعناع مع الثلج.", price: 1800, tags: ["vegan"] }, 1);
  await item(drinks.id, { name: "Spanish latte", nameAr: "سبانش لاتيه", description: "Espresso, milk and condensed milk.", descriptionAr: "إسبريسو وحليب وحليب مكثف.", price: 2200, tags: ["dairy"] }, 2);

  await item(desserts.id, { name: "Luqaimat", nameAr: "لقيمات", description: "Crisp dumplings with date syrup and sesame.", descriptionAr: "لقيمات مقرمشة مع دبس التمر والسمسم.", price: 2500, tags: ["vegetarian", "gluten", "sesame"] }, 0);
  await item(desserts.id, { name: "Kunafa", nameAr: "كنافة", description: "Warm cheese kunafa with pistachio.", descriptionAr: "كنافة بالجبن والفستق.", price: 3000, tags: ["vegetarian", "nuts", "dairy", "gluten"] }, 1);

  const [doneness] = await db.insert(modifierGroups).values({ itemId: burger.id, name: "Cooking", nameAr: "درجة الطهي", minSelect: 1, maxSelect: 1 }).returning();
  await db.insert(modifierOptions).values([
    { groupId: doneness.id, name: "Medium", nameAr: "متوسط", sortOrder: 0 }, { groupId: doneness.id, name: "Well done", nameAr: "مطهو جيداً", sortOrder: 1 },
  ]);
  const [extras] = await db.insert(modifierGroups).values({ itemId: burger.id, name: "Extras", nameAr: "إضافات", minSelect: 0, maxSelect: 3, sortOrder: 1 }).returning();
  await db.insert(modifierOptions).values([
    { groupId: extras.id, name: "Extra cheese", nameAr: "جبن إضافي", price: 500, sortOrder: 0 }, { groupId: extras.id, name: "Fries", nameAr: "بطاطس", price: 1200, sortOrder: 1 },
  ]);
  const [size] = await db.insert(modifierGroups).values({ itemId: karak.id, name: "Size", nameAr: "الحجم", minSelect: 1, maxSelect: 1 }).returning();
  await db.insert(modifierOptions).values([
    { groupId: size.id, name: "Regular", nameAr: "عادي", sortOrder: 0 }, { groupId: size.id, name: "Large", nameAr: "كبير", price: 400, sortOrder: 1 },
  ]);

  const inv = async (name: string, unit: string, unitCost: number, onHand: number, reorderLevel: number) =>
    (await db.insert(inventoryItems).values({ restaurantId: r.id, name, unit, unitCost, onHand, reorderLevel }).returning())[0];
  const beef = await inv("Wagyu beef patty", "pcs", 14, 60, 20);
  const bun = await inv("Brioche bun", "pcs", 1.5, 80, 30);
  const chicken = await inv("Chicken", "g", 0.025, 12000, 4000);
  const rice = await inv("Basmati rice", "g", 0.008, 25000, 5000);
  const milk = await inv("Evaporated milk", "ml", 0.012, 6000, 1500);
  await db.insert(recipeLines).values([
    { menuItemId: burger.id, inventoryItemId: beef.id, qty: 1 }, { menuItemId: burger.id, inventoryItemId: bun.id, qty: 1 },
    { menuItemId: machboos.id, inventoryItemId: chicken.id, qty: 350 }, { menuItemId: machboos.id, inventoryItemId: rice.id, qty: 200 },
    { menuItemId: karak.id, inventoryItemId: milk.id, qty: 60 },
  ]);
}
