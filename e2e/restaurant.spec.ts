import { test, expect, type Page, type Browser } from "@playwright/test";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/scanwise");
test.afterAll(() => sql.end());
test.describe.configure({ mode: "serial" });

const owner = `owner${Date.now()}@test.dev`;
let rid = "";
let slug = "";
let tokens: { label: string; token: string; slug: string }[] = [];

// Scanwise runs on :3000 (and hosts sign-in), Tablewise on :3001.
const MENU = process.env.MENU_URL ?? "http://localhost:3001";

/** Signs in on Scanwise and lands on a Tablewise page: one account for both apps. */
async function signIn(page: Page, email: string, next: string) {
  await page.goto(`${MENU}/login?next=${encodeURIComponent(next)}`);
  await expect(page).toHaveURL(/localhost:3000\/login/);
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.port === "3001" && u.pathname.startsWith(next));
}
async function staffPage(browser: Browser, name: string, pin: string) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const p = await ctx.newPage();
  await p.goto(`${MENU}/venue/${rid}/login`);
  await p.getByRole("button", { name: new RegExp(name) }).click();
  for (const d of pin) await p.getByRole("button", { name: d, exact: true }).click();
  await p.getByRole("button", { name: "Sign in" }).click();
  await p.waitForURL((u) => !u.pathname.endsWith("/login"));
  return p;
}

test("R1 owner sets up a restaurant with a sample menu, tables, staff and test payments", async ({ page }) => {
  await signIn(page, owner, "/restaurants");
  await page.getByLabel("Restaurant name").fill("Al Bidda Kitchen");
  await page.getByLabel("Tables to start with").fill("3");
  await page.getByRole("button", { name: "Create restaurant" }).click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}\?ok=/);
  rid = page.url().match(/restaurants\/([0-9a-f-]{36})/)![1];
  await expect(page.getByText("Your restaurant is ready")).toBeVisible();

  const [r] = await sql`select slug from restaurant where id = ${rid}`;
  slug = r.slug;
  tokens = (await sql`select t.label, t.token, c.slug from dining_table t join qr_code c on c.id = t.code_id where t.restaurant_id = ${rid} order by t.sort_order`) as never;
  expect(tokens).toHaveLength(3);

  await page.goto(`${MENU}/restaurants/${rid}/settings`);
  await page.getByLabel("Service charge %").fill("10");
  await page.getByLabel("Card payments at the table").selectOption("dev");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.goto(`${MENU}/restaurants/${rid}/staff`);
  for (const [name, role, pin] of [["Kamal", "kitchen", "5678"], ["Mona", "manager", "9999"], ["Wael", "waiter", "1234"]]) {
    await page.getByLabel("Name", { exact: true }).fill(name);
    await page.getByLabel("Role", { exact: true }).selectOption(role);
    await page.getByLabel("PIN (4–6 digits)").fill(pin);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText(`${name} can now sign in`)).toBeVisible();
  }

  // table codes don't use up the plan's editable codes
  await page.goto("/dashboard");
  await expect(page.getByText(/0 of 3 editable codes/).first()).toBeVisible();
  // the two apps link to each other
  await expect(page.getByRole("group", { name: "Apps" }).getByRole("link", { name: /Tablewise/ }).first()).toHaveAttribute("href", `${MENU}/restaurants`);
});

test("R2 scanning a table code opens that table's menu; guest orders in Arabic with required choices", async ({ page, request }) => {
  const res = await request.get(`/r/${tokens[0].slug}`, { maxRedirects: 0, headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1" } });
  expect(res.status()).toBe(302);
  expect(res.headers()["location"]).toBe(`${MENU}/m/${slug}/t/${tokens[0].token}`);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${MENU}/m/${slug}/t/${tokens[0].token}`);
  await expect(page.getByRole("heading", { name: "Al Bidda Kitchen" })).toBeVisible();
  await page.getByRole("button", { name: "عربي" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "الأطباق الرئيسية" })).toBeVisible();
  await page.getByRole("button", { name: "English", exact: true }).click();

  await page.getByRole("button", { name: /Wagyu burger/ }).first().click();
  const dlg = page.getByRole("dialog", { name: "Wagyu burger" });
  await expect(dlg.getByRole("button", { name: /Pick Cooking/ })).toBeDisabled();
  await dlg.getByLabel("Medium").check();
  await dlg.getByLabel("Fries").check();
  await dlg.getByRole("button", { name: "+", exact: true }).click();
  await dlg.getByRole("button", { name: /Add to order.*QAR 154\.00/ }).click();

  await page.getByRole("button", { name: /Karak tea/ }).click();
  await page.getByRole("dialog").getByLabel("Large").check();
  await page.getByRole("dialog").getByRole("button", { name: /Add to order/ }).click();

  await page.getByRole("button", { name: /View order/ }).click();
  await expect(page.getByRole("dialog", { name: "Your order" })).toContainText("QAR 166.00");
  await page.getByRole("button", { name: /Send order to kitchen/ }).click();
  await expect(page.getByRole("dialog", { name: "Your bill" })).toContainText("Received");
  await expect(page.getByRole("dialog", { name: "Your bill" })).toContainText("QAR 182.60"); // 166 + 10% service
});

test("R3 kitchen sees the order and bumps it to ready", async ({ browser }) => {
  const k = await staffPage(browser, "Kamal", "5678");
  await expect(k).toHaveURL(/\/kitchen$/);
  const ticket = k.locator("article", { hasText: tokens[0].label });
  await expect(ticket).toContainText("2 × Wagyu burger");
  test.info().annotations.push({ type: "ctx", description: "kitchen" });
  await expect(ticket).toContainText("Medium · Fries");
  await ticket.getByRole("button", { name: "Start" }).click();
  await k.locator("section[aria-label='Cooking'] article", { hasText: tokens[0].label }).getByRole("button", { name: "Ready" }).click();
  await expect(k.locator("section[aria-label='Ready to serve']")).toContainText(tokens[0].label);
  await expect.poll(async () => (await sql`select status from "order" where restaurant_id = ${rid}`)[0]?.status).toBe("ready");
  // stock came out by recipe: 2 patties
  const [p] = await sql`select on_hand from inventory_item where restaurant_id = ${rid} and name = 'Wagyu beef patty'`;
  expect(p.on_hand).toBe(58);
  await k.context().close();
});

test("R4 guests split the bill on their phones with a tip, then the rest; the bill closes itself", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${MENU}/m/${slug}/t/${tokens[0].token}`);
  await page.getByRole("button", { name: /^Bill.*182\.60/ }).click();
  const bill = page.getByRole("dialog", { name: "Your bill" });
  await expect(bill).toContainText("Ready");
  await bill.getByRole("button", { name: "Split equally" }).click();
  await bill.getByRole("button", { name: "10%" }).click();
  await bill.getByRole("button", { name: /^Pay QAR 100\.43/ }).click(); // 91.30 + 9.13 tip
  await expect(page.getByText("Test mode")).toBeVisible();
  await page.getByRole("button", { name: /Pay QAR 100\.43/ }).click();
  await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();

  await page.getByRole("link", { name: "Back to the menu" }).click();
  await page.getByRole("button", { name: /^Bill.*91\.30/ }).click();
  await expect(bill).toContainText("Left to pay");
  await bill.getByRole("button", { name: /^Pay QAR 91\.30/ }).click();
  await page.getByRole("button", { name: /Pay QAR 91\.30/ }).click();
  await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();
  await page.getByRole("link", { name: "See receipt" }).click();
  await expect(page.getByText(/TAX INVOICE 1/)).toBeVisible();
  await expect(page.getByText("182.60").first()).toBeVisible();
  const [t] = await sql`select status, total, invoice_no from tab where restaurant_id = ${rid} and table_id is not null order by opened_at limit 1`;
  expect(t).toMatchObject({ status: "closed", total: 18260, invoice_no: 1 });
});

test("R5 waiter can order but not take payment; manager discounts, takes cash with change, closes", async ({ browser }) => {
  const w = await staffPage(browser, "Wael", "1234");
  await w.goto(`${MENU}/venue/${rid}/pos`);
  await w.getByRole("button", { name: new RegExp(`^${tokens[1].label}`) }).click();
  await w.getByRole("button", { name: "+ Add items" }).or(w.getByRole("button", { name: "+ Add" })).first().click();
  await w.getByRole("button", { name: "Mains" }).click();
  await w.getByRole("button", { name: /^Chicken machboos/ }).click();
  await w.getByRole("button", { name: /^Chicken machboos/ }).click();
  await w.getByRole("button", { name: /Send to kitchen · QAR 110\.00/ }).click();
  await expect(w.getByText("Order #")).toBeVisible();
  await expect(w.getByRole("button", { name: /^Pay QAR/ })).toHaveCount(0);
  await w.context().close();

  const m = await staffPage(browser, "Mona", "9999");
  await m.goto(`${MENU}/venue/${rid}/pos`);
  await m.getByRole("button", { name: new RegExp(`^${tokens[1].label}`) }).click();
  await m.getByRole("button", { name: "Discount" }).click();
  await m.getByRole("button", { name: "10%" }).click();
  await m.getByLabel("Reason").fill("Regular guest");
  await m.getByRole("button", { name: "Apply" }).click();
  await expect(m.getByText(/Discount · Regular guest/)).toBeVisible();
  await m.getByRole("button", { name: /^Pay QAR 108\.90/ }).click(); // (110 − 11) × 1.1
  await m.getByLabel("Cash given").fill("200");
  await expect(m.getByText("Change: QAR 91.10")).toBeVisible();
  await m.getByRole("button", { name: /Take QAR 108\.90 cash/ }).click();
  await expect(m.getByText(/Closed · Invoice 2/)).toBeVisible();
  const [t] = await sql`select t.status, t.total, t.discount from tab t join dining_table d on d.id = t.table_id where d.token = ${tokens[1].token}`;
  expect(t).toMatchObject({ status: "closed", total: 10890, discount: 1100 });
  await m.context().close();
});

test("R6 owner closes the day, sees reports, and exports a balanced Xero journal", async ({ page, request }) => {
  await signIn(page, owner, `/venue/${rid}/close`);
  await expect(page.getByText("Cash expected in drawer")).toBeVisible();
  await expect(page.getByText("QAR 108.90").first()).toBeVisible();
  await page.getByLabel("Cash counted in drawer (QAR)").fill("108.90");
  await page.getByRole("button", { name: /Close the day/ }).click();
  await page.waitForURL(/\/closes\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Drawer balances")).toBeVisible();
  await expect(page.getByText("Z report #1")).toBeVisible();

  await page.goto(`${MENU}/restaurants/${rid}/reports`);
  await expect(page.getByText("Net sales").first()).toBeVisible();
  await expect(page.locator("text=QAR 265.00").first()).toBeVisible(); // 166 + 99

  const csv = await (await page.request.get(`${MENU}/api/restaurants/${rid}/export?kind=xero&range=today`)).text();
  const rows = csv.trim().split(/\r\n/).slice(1).map((l) => l.split(","));
  const sum = rows.reduce((a, r) => a + Math.round(parseFloat(r[5]) * 100), 0);
  expect(rows.length).toBeGreaterThan(4);
  expect(sum).toBe(0);
  void request;
});

test("R7 back office: edit a dish, receive stock with its expense, add an expense and a table, export bills", async ({ page }) => {
  await signIn(page, owner, `/restaurants/${rid}/menu`);
  await page.getByRole("link", { name: /^Falafel bowl/ }).click();
  await page.getByLabel("Price (QAR)").fill("39.50");
  await page.getByText("Contains nuts").click();
  await page.getByRole("button", { name: "Save dish" }).click();
  await expect(page.getByText("Dish saved.")).toBeVisible();
  const [f] = await sql`select price, tags from menu_item where restaurant_id = ${rid} and name = 'Falafel bowl'`;
  expect(f.price).toBe(3950);
  expect(f.tags).toContain("nuts");

  await page.goto(`${MENU}/restaurants/${rid}/inventory`);
  await page.getByLabel("Ingredient", { exact: true }).selectOption({ label: "Wagyu beef patty (pcs)" });
  await page.getByLabel("Quantity", { exact: true }).fill("40");
  await page.getByLabel("Amount paid").fill("640");
  await page.getByLabel("Supplier").fill("Doha Meats");
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByText("Received 40 pcs of Wagyu beef patty.")).toBeVisible();
  const [inv] = await sql`select on_hand, unit_cost from inventory_item where restaurant_id = ${rid} and name = 'Wagyu beef patty'`;
  expect(inv.on_hand).toBe(98); // 60 − 2 sold + 40 received
  expect(inv.unit_cost).toBeCloseTo((58 * 14 + 640) / 98, 4); // weighted average cost

  await page.goto(`${MENU}/restaurants/${rid}/expenses`);
  await expect(page.getByRole("cell", { name: "Doha Meats" })).toBeVisible();
  await page.getByLabel("Amount (QAR)").fill("1200");
  await page.getByLabel("Category").selectOption("Utilities");
  await page.getByLabel("Supplier").fill("Kahramaa");
  await page.getByLabel("Paid by").selectOption("bank");
  await page.getByRole("button", { name: "Add expense" }).click();
  await expect(page.getByText("Expense added.")).toBeVisible();
  await expect(page.getByText("QAR 1,840.00").first()).toBeVisible();

  await page.goto(`${MENU}/restaurants/${rid}/tables`);
  await page.getByLabel("Area", { exact: true }).fill("Terrace");
  await page.getByRole("button", { name: "Add tables" }).click();
  await expect(page.getByText("Added 1 table")).toBeVisible();
  await expect(page.getByText("Terrace · 4 seats")).toBeVisible();

  await page.goto(`${MENU}/restaurants/${rid}/reports?range=today`);
  await expect(page.getByText("Net profit")).toBeVisible();
  const bills = await (await page.request.get(`${MENU}/api/restaurants/${rid}/export?kind=bills&range=today`)).text();
  expect(bills.split(/\r\n/).filter(Boolean)).toHaveLength(3); // header + 2 bills
  const qb = await (await page.request.get(`${MENU}/api/restaurants/${rid}/export?kind=quickbooks&range=today`)).text();
  const rows = qb.trim().split(/\r\n/).slice(1).map((l) => l.split(","));
  const debit = rows.reduce((a, r) => a + Math.round(parseFloat(r[3] || "0") * 100), 0);
  const credit = rows.reduce((a, r) => a + Math.round(parseFloat(r[4] || "0") * 100), 0);
  expect(debit).toBe(credit);
});
