import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";

// Upgrades: hosted pages, scheduled links, print templates, brand kit, CSV + tracking (ScanWise);
// delivery apps, offline till, feedback, WhatsApp log, Arabic staff screens, kitchen ticket (Tablewise).
const sql = postgres(process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/scanwise");
test.afterAll(() => sql.end());
test.describe.configure({ mode: "serial" });

const MENU = process.env.MENU_URL ?? "http://localhost:3001";
const qrOwner = `up${Date.now()}@test.dev`;
const owner = `upr${Date.now()}@test.dev`;
let rid = "";

async function signIn(page: Page, email: string, next: string, app: "menu" | "qr" = "qr") {
  await page.goto(app === "menu" ? `${MENU}/login?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`);
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname.startsWith(next));
}
const minimalPdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

test("U1 hosted pages: link in bio, business card, PDF and review page with stars", async ({ page, request }) => {
  await signIn(page, qrOwner, "/dashboard");
  await sql`update "user" set plan = 'business' where email = ${qrOwner}`;

  // link in bio
  await page.goto("/dashboard/new?type=bio");
  await expect(page.getByRole("radio", { name: /Static/ })).toBeDisabled();
  await page.getByLabel("Title").fill("Karak Corner");
  await page.getByLabel(/Links/).fill("Menu | https://example.com/menu\nOrder | https://example.com/order");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);
  const [bio] = await sql`select slug from qr_code where name like 'Link%' or (type = 'bio') order by created_at desc limit 1`;
  const r = await request.get(`/r/${bio.slug}`, { maxRedirects: 0 });
  expect(r.status()).toBe(302);
  expect(r.headers().location).toContain(`/p/${bio.slug}`);
  await page.goto(`/p/${bio.slug}`);
  await expect(page.getByRole("heading", { name: "Karak Corner" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Order" })).toHaveAttribute("href", "https://example.com/order");

  // business card with vCard download
  await page.goto("/dashboard/new?type=card");
  await page.getByLabel("Full name").fill("Sara Al-Kuwari");
  await page.getByLabel(/^Mobile/).fill("+974 5555 1234");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);
  const [card] = await sql`select slug from qr_code where type = 'card' order by created_at desc limit 1`;
  const v = await request.get(`/p/${card.slug}/vcf`);
  expect(await v.text()).toContain("Sara");

  // PDF upload, served back
  await page.goto("/dashboard/new?type=pdf");
  await page.getByLabel("Title").fill("Price list");
  await page.locator('input[type="file"][accept="application/pdf"]').setInputFiles({ name: "prices.pdf", mimeType: "application/pdf", buffer: minimalPdf });
  await expect(page.getByText("prices.pdf")).toBeVisible();
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);
  const [pdf] = await sql`select c.slug, f.size from qr_code c join code_file f on f.code_id = c.id where c.type = 'pdf' order by c.created_at desc limit 1`;
  expect(pdf.size).toBe(minimalPdf.length);
  const f = await request.get(`/p/${pdf.slug}/file`);
  expect(f.headers()["content-type"]).toBe("application/pdf");

  // review page: 5 stars go to Google, 2 stars leave a private note
  await page.goto("/dashboard/new?type=review");
  await page.getByLabel(/Business/).fill("Corniche Café");
  await page.getByLabel(/Google review link/).fill("https://g.page/r/test/review");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);
  const codeUrl = page.url().split("?")[0];
  const [rev] = await sql`select slug from qr_code where type = 'review' order by created_at desc limit 1`;
  const five = await request.post(`/api/p/${rev.slug}/feedback`, { data: { rating: 5 } });
  expect((await five.json()).google).toBe("https://g.page/r/test/review");
  await page.goto(`/p/${rev.slug}`);
  await page.getByRole("radio", { name: "2 stars" }).click();
  await page.getByLabel("What could be better").fill("Cold coffee");
  await page.getByRole("button", { name: "Send privately" }).click();
  await expect(page.getByText(/Thank you/)).toBeVisible();
  await page.goto(`${codeUrl}?tab=stats`);
  await expect(page.getByText("Cold coffee")).toBeVisible();
  await expect(page.getByText(/3\.5 average from 2/)).toBeVisible();
});

test("U2 scheduled link, end date, UTM tags, CSV export, print templates and brand kit", async ({ page, request }) => {
  await signIn(page, qrOwner, "/dashboard");
  await page.goto("/dashboard/new?type=url");
  await page.getByLabel("Destination URL").fill("https://example.com/now");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);
  const id = page.url().match(/codes\/([0-9a-f-]{36})/)![1];
  const [c] = await sql`select slug from qr_code where id = ${id}`;

  // UTM on, via the settings API (as the form does)
  await page.goto("/dashboard/settings");
  await page.getByRole("checkbox", { name: /Add UTM tags/ }).check();
  await page.getByRole("button", { name: "Save tracking" }).click();
  await expect(page.getByText("Saved. New scans use these settings.")).toBeVisible();
  let r = await request.get(`/r/${c.slug}`, { maxRedirects: 0 });
  expect(r.headers().location).toContain("utm_medium=qr");

  // a date rule already running sends scans to the sale page
  await sql`update qr_code set rules = ${sql.json([{ kind: "date", from: "2020-01-01T00:00", url: "https://example.com/sale" }])} where id = ${id}`;
  r = await request.get(`/r/${c.slug}`, { maxRedirects: 0 });
  expect(r.headers().location).toContain("example.com/sale");

  // ended: goes to the "after it ends" page
  await sql`update qr_code set expires_at = now() - interval '1 minute', expired_url = 'https://example.com/ended' where id = ${id}`;
  r = await request.get(`/r/${c.slug}`, { maxRedirects: 0 });
  expect(r.headers().location).toMatch(/^https:\/\/example.com\/ended/);

  const csv = await page.request.get(`/api/codes/${id}/scans.csv?range=30d`);
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect((await csv.text()).split("\r\n").length).toBeGreaterThanOrEqual(3);

  await page.goto(`/print/${id}`);
  await page.getByRole("tab", { name: "Stickers" }).click();
  await expect(page.locator(".sheet svg")).toHaveCount(12);

  // brand kit: save this style, new codes start in it
  await page.goto(`/dashboard/codes/${id}`);
  await page.getByRole("button", { name: "Use this style for all new codes" }).click();
  await expect(page.getByText("Saved as your brand kit ✓")).toBeVisible();
  const [u] = await sql`select brand_kit from "user" where email = ${qrOwner}`;
  expect(u.brand_kit).toBeTruthy();
});

test("U3 ScanWise dashboard in Arabic", async ({ page }) => {
  await signIn(page, qrOwner, "/dashboard");
  await page.goto("/dashboard/settings");
  await page.getByRole("radio", { name: "العربية" }).click();
  await expect(page.locator('[dir="rtl"]').first()).toBeVisible();
  await expect(page.getByRole("link", { name: "رموزي" }).first()).toBeVisible();
  await page.getByRole("radio", { name: "English" }).click();
  await expect(page.getByRole("link", { name: "My codes" }).first()).toBeVisible();
});

test("U4 Tablewise: delivery app order by webhook and at the POS, channel report with commission", async ({ page, request }) => {
  await signIn(page, owner, "/restaurants", "menu");
  await page.getByLabel("Restaurant name").fill("Souq Grill");
  await page.getByLabel("Tables to start with").fill("2");
  await page.getByRole("button", { name: "Create restaurant" }).click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}\?ok=/);
  rid = page.url().match(/restaurants\/([0-9a-f-]{36})/)![1];

  await page.goto(`${MENU}/restaurants/${rid}/settings`);
  await page.getByRole("checkbox", { name: "Talabat" }).check();
  await page.getByLabel("Talabat commission %").fill("20");
  await page.getByRole("button", { name: "Save apps" }).click();
  await expect(page.getByText("Delivery apps saved.")).toBeVisible();
  await page.getByRole("button", { name: "Make a secret" }).click();
  await expect(page.getByText(/New secret made/)).toBeVisible();
  const [{ extras }] = await sql`select extras from restaurant where id = ${rid}`;
  const [dish] = await sql`select name, price from menu_item where restaurant_id = ${rid} and active order by sort_order limit 1`;

  const bad = await request.post(`${MENU}/api/hooks/delivery/${rid}`, { headers: { authorization: "Bearer nope" }, data: {} });
  expect(bad.status()).toBe(401);
  const body = { app: "talabat", ref: "TB-77", customerName: "Ali", items: [{ name: dish.name, qty: 2 }] };
  const ok = await request.post(`${MENU}/api/hooks/delivery/${rid}`, { headers: { authorization: `Bearer ${extras.webhookSecret}` }, data: body });
  expect(ok.status()).toBe(201);
  const again = await request.post(`${MENU}/api/hooks/delivery/${rid}`, { headers: { authorization: `Bearer ${extras.webhookSecret}` }, data: body });
  expect((await again.json()).duplicate).toBe(true);

  await page.goto(`${MENU}/venue/${rid}/kitchen`);
  await expect(page.getByText(/Talabat #TB-77/).first()).toBeVisible();

  // keyed in on the POS
  await page.goto(`${MENU}/venue/${rid}/pos`);
  await expect(page.getByText("Talabat #TB-77").first()).toBeVisible();
  await page.getByRole("button", { name: "+ Delivery app" }).click();
  await page.getByLabel("App order number").fill("TB-78");
  await page.getByRole("button", { name: "Open and add items" }).click();
  await expect(page.getByText("Delivery app order #TB-78").or(page.getByPlaceholder("Search dishes"))).toBeVisible();

  // pay the webhook order, then the report shows Talabat with 20% off
  await page.goto(`${MENU}/venue/${rid}/pos`);
  await page.getByRole("button", { name: /Talabat #TB-77|Ali/ }).first().click();
  await page.getByRole("button", { name: /^Pay QAR/ }).click();
  await page.getByRole("button", { name: /^Take QAR .* cash/ }).click();
  await expect(page.getByText(/Closed · Invoice/)).toBeVisible();
  await page.goto(`${MENU}/restaurants/${rid}/reports`);
  const row = page.getByRole("region", { name: "Sales by channel" }).getByRole("row", { name: /Talabat/ });
  await expect(row).toContainText("(20%)");
});

test("U5 offline till: an order made with no connection is sent once when it's back", async ({ page, context }) => {
  await signIn(page, owner, `/venue/${rid}/pos`, "menu");
  await page.getByRole("button", { name: /^Table 1/ }).click();
  await page.getByRole("button", { name: "+ Add items" }).or(page.getByRole("button", { name: "+ Add" })).first().click();
  const [dish] = await sql`select name from menu_item where restaurant_id = ${rid} and active and not sold_out order by sort_order limit 1`;
  await page.getByPlaceholder("Search dishes").fill(dish.name);
  await page.getByRole("button", { name: new RegExp(`^${dish.name}`) }).first().click();
  await context.setOffline(true);
  await page.getByRole("button", { name: /Send to kitchen/ }).click();
  await expect(page.getByText(/Saved on this device/)).toBeVisible();
  await expect(page.getByText("1 waiting to send")).toBeVisible();
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText(/Everything saved offline has been sent/)).toBeVisible({ timeout: 20_000 });
  const rows = await sql`select o.client_key from "order" o join tab t on t.id = o.tab_id join dining_table d on d.id = t.table_id where d.restaurant_id = ${rid} and d.label = 'Table 1'`;
  expect(rows.length).toBe(1);
  expect(rows[0].client_key).toBeTruthy();
});

test("U6 feedback after paying, WhatsApp log, Arabic staff screens and kitchen ticket", async ({ page }) => {
  await signIn(page, owner, `/restaurants/${rid}/settings`, "menu");
  await page.getByLabel("Google review link").fill("https://g.page/r/souq/review");
  await page.getByRole("button", { name: "Save feedback" }).click();
  await expect(page.getByText("Feedback settings saved.")).toBeVisible();

  const [t] = await sql`select id, guest_key from tab where restaurant_id = ${rid} and status = 'closed' limit 1`;
  await page.goto(`${MENU}/receipt/${t.id}?k=${t.guest_key}`);
  await page.getByRole("radio", { name: "5 stars" }).click();
  await expect(page.getByRole("link", { name: "Write a Google review" })).toHaveAttribute("href", "https://g.page/r/souq/review");
  await page.goto(`${MENU}/restaurants/${rid}/feedback`);
  await expect(page.getByText("Sent to Google").last()).toBeVisible();

  // test WhatsApp without the API: one-tap link, logged as sent by hand
  await page.goto(`${MENU}/restaurants/${rid}/settings#whatsapp`);
  await page.getByLabel("Mobile for a test message").fill("55551234");
  const [req] = await Promise.all([page.waitForRequest((r) => r.url().startsWith("https://wa.me/97455551234")).catch(() => null), page.getByRole("button", { name: "Send a test" }).click()]);
  expect(req).toBeTruthy();
  const [m] = await sql`select status, "to" from wa_message where restaurant_id = ${rid} order by id desc limit 1`;
  expect(m).toMatchObject({ status: "offered", to: "97455551234" });

  // staff screens in Arabic
  await page.goto(`${MENU}/restaurants/${rid}/settings`);
  await page.getByLabel("POS and kitchen language").selectOption("ar");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Printing and staff screens saved.")).toBeVisible();
  await page.goto(`${MENU}/venue/${rid}/kitchen`);
  await expect(page.locator('[dir="rtl"]').first()).toBeAttached();
  await expect(page.getByRole("heading", { name: /قيد الطهي/ })).toBeVisible();

  const [o] = await sql`select id, number from "order" where restaurant_id = ${rid} limit 1`;
  await page.goto(`${MENU}/venue/${rid}/ticket/${o.id}`);
  await expect(page.getByText(`#${o.number}`)).toBeVisible();
});

test("U7 no account: link in bio and PDF on the website lead to a free account with the details kept", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: "Bio" }).first().click();
  await page.getByLabel("Title").first().fill("Karak Corner");
  await page.getByLabel(/Links/).first().fill("Menu | https://example.com/menu");
  await expect(page.getByRole("figure", { name: "Preview of the page people see" }).getByText("Karak Corner")).toBeVisible();
  await page.getByRole("button", { name: "Create this code free" }).click();
  await page.waitForURL(/\/login/);
  const email = `pub${Date.now()}@test.dev`;
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/dashboard\/new\?type=bio/);
  await expect(page.getByLabel("Title")).toHaveValue("Karak Corner");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/[0-9a-f-]{36}/);

  // PDF type page on the website
  await page.context().clearCookies();
  await page.goto("/qr/pdf");
  await expect(page.getByRole("button", { name: "Create this code free" })).toBeVisible();
  await expect(page.getByText("What people see when they scan")).toBeVisible();
});

test("U8 an unreadable old sign-in cookie is cleared, and signing in works", async ({ page, context }) => {
  await context.addCookies([{ name: "authjs.session-token", value: "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..stale.cookie.value", domain: "localhost", path: "/" }]);
  await page.goto("/dashboard");
  await page.waitForURL(/\/login\?reset=1/);
  expect((await context.cookies()).some((c) => c.name === "authjs.session-token" && c.value.includes("stale"))).toBe(false);
  await page.getByPlaceholder("you@example.com").fill(`stale${Date.now()}@test.dev`);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/dashboard"));
  await expect(page.getByRole("link", { name: "My codes" }).first()).toBeVisible();
});
