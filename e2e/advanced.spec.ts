import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";

// New features: loyalty, promo codes, happy hour, online ordering, bookings, insights, branches (Tablewise)
// and bulk create, smart links, A/B tests, teams, custom domains (ScanWise).
const sql = postgres(process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/scanwise");
test.afterAll(() => sql.end());
test.describe.configure({ mode: "serial" });

const MENU = process.env.MENU_URL ?? "http://localhost:3001";
const owner = `adv${Date.now()}@test.dev`;
const qrOwner = `sw${Date.now()}@test.dev`;
const teammate = `mate${Date.now()}@test.dev`;
let rid = "", slug = "", token = "";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0 Safari/537.36";

async function signIn(page: Page, email: string, next: string, app: "menu" | "qr" = "menu") {
  await page.goto(app === "menu" ? `${MENU}/login?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`);
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname.startsWith(next));
}

test("A1 offers: happy hour price, promo code and loyalty points on a guest's bill", async ({ page }) => {
  await signIn(page, owner, "/restaurants");
  await page.getByLabel("Restaurant name").fill("Corniche Café");
  await page.getByLabel("Tables to start with").fill("2");
  await page.getByRole("button", { name: "Create restaurant" }).click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}\?ok=/);
  rid = page.url().match(/restaurants\/([0-9a-f-]{36})/)![1];
  [{ slug }] = await sql`select slug from restaurant where id = ${rid}`;
  [{ token }] = await sql`select token from dining_table where restaurant_id = ${rid} order by sort_order limit 1`;
  await page.goto(`${MENU}/restaurants/${rid}/settings`);
  await page.getByLabel("Card payments at the table").selectOption("dev");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.goto(`${MENU}/restaurants/${rid}/offers`);
  await page.getByRole("checkbox", { name: "Loyalty programme on" }).check();
  await page.getByRole("button", { name: "Save loyalty" }).click();
  await expect(page.getByText("Loyalty settings saved.")).toBeVisible();
  await page.getByLabel("Code", { exact: true }).fill("welcome10");
  await page.getByLabel("Value", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Create code" }).click();
  await expect(page.getByText("Promo WELCOME10 created.")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("All-day mains");
  await page.getByLabel("Percent off").fill("20");
  await page.getByLabel("From", { exact: true }).last().fill("00:00");
  await page.getByLabel("Until", { exact: true }).last().fill("23:59");
  await page.getByRole("checkbox", { name: "Mains" }).check();
  await page.getByRole("button", { name: "Add happy hour" }).click();
  await expect(page.getByText("All-day mains added.")).toBeVisible();
  await expect(page.getByText(/On now: All-day mains/)).toBeVisible();

  // guest sees the offer and gets it on the bill
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${MENU}/m/${slug}/t/${token}`);
  const dish = page.getByRole("button", { name: /^Chicken machboos/ }).last();
  await expect(dish).toContainText("−20%");
  await expect(dish).toContainText("QAR 44.00");
  await dish.click();
  await page.getByRole("dialog").getByRole("button", { name: /Add to order.*QAR 44\.00/ }).click();
  await page.getByRole("button", { name: /View order/ }).click();
  await page.getByRole("button", { name: /Send order to kitchen/ }).click();
  const bill = page.getByRole("dialog", { name: "Your bill" });
  await expect(bill).toContainText("All-day mains −20%");
  await bill.getByPlaceholder("Promo code").fill("welcome10");
  await bill.getByRole("button", { name: "Apply" }).first().click();
  await expect(bill).toContainText("Promo WELCOME10");
  await expect(bill).toContainText("−QAR 4.40");
  await bill.getByPlaceholder("Mobile number").fill("5555 1234");
  await bill.getByPlaceholder("Your name (optional)").fill("Sara");
  await bill.getByRole("button", { name: "Apply" }).click();
  await expect(bill).toContainText("•••1234");
  await bill.getByRole("button", { name: /^Pay QAR 39\.60/ }).click();
  await page.getByRole("button", { name: /Pay QAR 39\.60/ }).click();
  await expect(page.getByRole("heading", { name: "Payment received" })).toBeVisible();
  await expect.poll(async () => (await sql`select points, visits, name from loyalty_member where restaurant_id = ${rid} and phone = '+97455551234'`)[0]).toMatchObject({ points: 39, visits: 1, name: "Sara" });
  const [p] = await sql`select uses from promo where restaurant_id = ${rid} and code = 'WELCOME10'`;
  expect(p.uses).toBe(1);
});

test("A2 online ordering: a delivery order reaches the kitchen; a booking is confirmed", async ({ page, browser }) => {
  await signIn(page, owner, `/restaurants/${rid}/online`);
  for (const k of ["Online ordering", "Pickup", "Delivery", "Take table bookings"]) await page.getByRole("checkbox", { name: k }).check();
  await page.getByLabel("Open from").fill("00:00");
  await page.getByLabel("Until").fill("23:59");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Online settings saved.")).toBeVisible();

  const g = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await g.goto(`${MENU}/o/${slug}`);
  await expect(g.getByText(/Delivery · QAR 10\.00/)).toBeVisible();
  await g.getByRole("button", { name: /^Chicken machboos/ }).last().click();
  await g.getByRole("dialog").getByRole("button", { name: /Add to order/ }).click();
  await g.getByRole("button", { name: /Checkout/ }).click();
  const co = g.getByRole("dialog", { name: "Checkout" });
  await co.getByRole("button", { name: "Delivery" }).click();
  await co.getByPlaceholder("Your name").fill("Omar");
  await co.getByPlaceholder("Mobile number").fill("+974 6666 7777");
  await co.getByPlaceholder(/Delivery address/).fill("West Bay, Street 820, Tower 3, flat 12");
  await co.getByRole("button", { name: "Pay when I collect" }).click();
  await co.getByRole("button", { name: /Place order.*QAR 54\.00/ }).click();
  await expect(g.getByRole("heading", { name: /Delivery order #/ })).toBeVisible();
  await expect(g.getByText("West Bay, Street 820")).toBeVisible();
  const [t] = await sql`select kind, channel, customer_phone from tab where restaurant_id = ${rid} and channel = 'online'`;
  expect(t).toMatchObject({ kind: "delivery", channel: "online", customer_phone: "+97466667777" });

  await g.goto(`${MENU}/o/${slug}/book`);
  await g.getByRole("button", { name: "4", exact: true }).click();
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  await g.getByLabel("Date").fill(tomorrow);
  await g.getByLabel(/^Time/).fill("20:00");
  await g.getByLabel("Name").fill("Omar");
  await g.getByLabel("Mobile").fill("66667777");
  await g.getByRole("button", { name: "Request a table for 4" }).click();
  await expect(g.getByText("Waiting for the restaurant to confirm")).toBeVisible();
  const bookingUrl = g.url();

  await page.reload();
  await expect(page.getByText("1 to confirm")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Booking updated.")).toBeVisible();
  await g.goto(bookingUrl);
  await expect(g.getByText("Confirmed", { exact: true })).toBeVisible();
  await g.context().close();
});

test("A3 insights, a second branch that copies the menu, and the group report", async ({ page }) => {
  await signIn(page, owner, `/restaurants/${rid}/insights`);
  await expect(page.getByText("Net sales")).toBeVisible();
  await expect(page.getByRole("heading", { name: "What to do next" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Menu performance" })).toBeVisible();

  await sql`update "user" set menu_plan = 'pro' where email = ${owner}`;
  await page.goto(`${MENU}/restaurants`);
  await page.getByText("+ Add another restaurant").click();
  await page.getByLabel("Restaurant name").fill("Corniche Café Lusail");
  await page.getByText("Start with a sample menu").click();
  await page.getByRole("button", { name: "Create restaurant" }).click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}\?ok=/);
  const branch = page.url().match(/restaurants\/([0-9a-f-]{36})/)![1];
  await page.goto(`${MENU}/restaurants/${branch}/menu`);
  await page.getByRole("button", { name: "Copy menu" }).click();
  await expect(page.getByText(/Menu synced from Corniche Café/)).toBeVisible();
  await expect(page.getByText("Follows Corniche Café's menu")).toBeVisible();
  const [{ n }] = await sql`select count(*)::int n from menu_item where restaurant_id = ${branch} and source_item_id is not null`;
  expect(n).toBeGreaterThan(5);

  await page.goto(`${MENU}/restaurants/group`);
  await expect(page.getByRole("link", { name: "Corniche Café Lusail" })).toBeVisible();
  await expect(page.getByText("Follows Corniche Café")).toBeVisible();
  await expect(page.getByText("Best sellers across the group")).toBeVisible();
});

let codeSlug = "";
test("S1 bulk create from a CSV and download every code as a ZIP", async ({ page }) => {
  await signIn(page, qrOwner, "/dashboard", "qr");
  await sql`update "user" set plan = 'business' where email = ${qrOwner}`;
  await page.goto("/dashboard/bulk");
  await page.getByRole("textbox", { name: "CSV" }).fill("name,url\nTable 1,example.com/t1\nTable 2,https://example.com/t2\nFlyer,https://example.com/offer");
  await page.getByLabel("Name this upload").fill("Launch");
  await page.getByRole("button", { name: "Make 3 codes" }).click();
  await expect(page.getByText("3 codes made.")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download ZIP" }).first().click();
  expect((await dl).suggestedFilename()).toBe("launch-qr-codes.zip");
  [{ slug: codeSlug }] = await sql`select c.slug from qr_code c join "user" u on u.id = c.user_id where u.email = ${qrOwner} and c.name = 'Flyer'`;
});

test("S2 smart link sends iPhones elsewhere, and an A/B test splits everyone else", async ({ page, request }) => {
  await signIn(page, qrOwner, "/dashboard", "qr");
  await page.getByRole("link", { name: /Flyer/ }).first().click();
  await page.getByRole("button", { name: "+ By device" }).click();
  await page.getByLabel("Rule destination").fill("https://apps.apple.com/app/example");
  await page.getByRole("checkbox", { name: /Split the people/ }).check();
  await page.getByLabel("Page A").fill("https://example.com/a");
  await page.getByLabel("Share for A").fill("0");
  await page.getByLabel("Page B").fill("https://example.com/b");
  await page.getByLabel("Share for B").fill("100");
  await page.getByRole("button", { name: "Save smart link" }).click();
  await expect(page.getByText(/Saved\. New scans follow/)).toBeVisible();

  const ios = await request.get(`/r/${codeSlug}`, { maxRedirects: 0, headers: { "user-agent": IPHONE } });
  expect(ios.headers()["location"]).toBe("https://apps.apple.com/app/example");
  const desk = await request.get(`/r/${codeSlug}`, { maxRedirects: 0, headers: { "user-agent": DESKTOP } });
  expect(desk.headers()["location"]).toBe("https://example.com/b");
  await expect.poll(async () => (await sql`select variant from scan s join qr_code c on c.id = s.code_id where c.slug = ${codeSlug} order by s.id`).map((r) => r.variant)).toEqual(["rule:ios", "ab:B"]);
});

test("S3 team: a viewer joins the workspace and sees the codes; domains wait for DNS", async ({ page, browser }) => {
  await signIn(page, qrOwner, "/dashboard/team", "qr");
  await page.getByLabel("Their Google email").fill(teammate);
  await page.getByLabel("Role").selectOption("viewer");
  await page.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByText(`${teammate} invited.`)).toBeVisible();

  const m = await (await browser.newContext()).newPage();
  await signIn(m, teammate, "/dashboard", "qr");
  await m.getByLabel("Workspace").selectOption({ label: new RegExp(`${qrOwner.split("@")[0]}.*viewer`) as never }).catch(async () => {
    const opts = await m.getByLabel("Workspace").locator("option").allTextContents();
    await m.getByLabel("Workspace").selectOption({ label: opts.find((o) => o.includes("viewer"))! });
  });
  await m.getByRole("button", { name: "Go" }).click();
  await expect(m.getByText("Flyer").first()).toBeVisible();
  await m.goto("/dashboard/new");
  await expect(m).toHaveURL(/\/dashboard$/);
  await m.context().close();

  await page.goto("/dashboard/domains");
  const host = `go.c${Date.now()}-example.com`;
  await page.getByLabel("Subdomain").fill(host);
  await page.getByRole("button", { name: "Add domain" }).click();
  await expect(page.getByText(`${host} added.`)).toBeVisible();
  await expect(page.getByText("Waiting for DNS")).toBeVisible();
  await expect(page.getByText("cname.vercel-dns.com")).toBeVisible();
});
