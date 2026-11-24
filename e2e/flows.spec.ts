import { test, expect, type Page } from "@playwright/test";
import postgres from "postgres";

const sql = postgres("postgresql://qr:qr@localhost:5432/qrapp");
test.afterAll(() => sql.end());

async function signIn(page: Page, email: string, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname.startsWith(next));
}
const fresh = () => `t${Date.now()}${Math.floor(Math.random() * 1e4)}@test.dev`;

test("F01 instant static code: https added, bad scheme rejected, PNG + SVG download", async ({ page }) => {
  await page.goto("/");
  const url = page.getByLabel("Destination URL");
  await url.fill("javascript:alert(1)");
  await expect(page.locator("p[role=alert]")).toContainText("http");
  await url.fill("example.com/menu");
  await expect(page.getByRole("img", { name: "QR code preview" })).toBeVisible();
  const png = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  expect((await png).suggestedFilename()).toMatch(/\.png$/);
  const svg = page.waitForEvent("download");
  await page.getByRole("button", { name: "SVG for print" }).click();
  expect((await svg).suggestedFilename()).toMatch(/\.svg$/);
});

test("F01b Wi-Fi type page works without an account", async ({ page }) => {
  await page.goto("/qr/wifi");
  await page.getByLabel("Network name (SSID)").fill("Cafe-Guest");
  await page.getByLabel("Password").fill("hunter22");
  await expect(page.getByRole("img", { name: "QR code preview" })).toBeVisible();
});

test("F02–F04 create editable code, scan it, change destination, pause, delete", async ({ page, request }) => {
  await signIn(page, fresh(), "/dashboard/new");
  await page.getByLabel("Name").fill("Table menu");
  await page.getByLabel("Destination URL").fill("example.com/menu-v1");
  await page.getByRole("tab", { name: "Colours" }).click();
  await page.locator("#c-fg").fill("#eeeeee"); // too light
  await expect(page.locator("main [role=alert], aside [role=alert]").first()).toContainText("contrast");
  await page.locator("#c-fg").fill("#3b1fd1");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/\/dashboard\/codes\/.+created=1/);
  const short = await page.locator("a[href*='/r/']").first().getAttribute("href");
  expect(short).toMatch(/\/r\/[0-9A-Za-z]{10}$/);
  const path = new URL(short!).pathname;

  // scan: single 302 to destination, scan recorded, bot counted apart
  let r = await request.get(path, { maxRedirects: 0, headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1" } });
  expect(r.status()).toBe(302);
  expect(r.headers()["location"]).toBe("https://example.com/menu-v1");
  await request.get(path, { maxRedirects: 0, headers: { "user-agent": "facebookexternalhit/1.1" } });

  // change destination; printed link unchanged
  await page.getByLabel("Destination URL").fill("https://example.com/menu-v2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Saved ✓" })).toBeVisible();
  r = await request.get(path, { maxRedirects: 0 });
  expect(r.headers()["location"]).toBe("https://example.com/menu-v2");

  // analytics show human scans only
  await page.getByRole("link", { name: "Scans" }).click();
  await expect(page.locator("text=Link previews & bots").locator("..")).toContainText("1");

  // pause -> inactive page
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused: anyone who scans it")).toBeVisible();
  r = await request.get(path, { maxRedirects: 0 });
  expect(r.status()).toBe(200);
  expect(await r.text()).toContain("switched off");

  // delete -> removed page, slug not reused
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await page.waitForURL("**/dashboard");
  r = await request.get(path, { maxRedirects: 0 });
  expect(r.status()).toBe(410);
});

test("destination rules block private addresses and own short links", async ({ page }) => {
  await signIn(page, fresh(), "/dashboard/new");
  for (const bad of ["http://192.168.1.1/admin", "http://localhost:3000/r/abc"]) {
    await page.getByLabel("Destination URL").fill(bad);
    await page.getByRole("button", { name: "Create QR code" }).click();
    await expect(page.locator("aside [role=alert]").last()).toContainText(/private|short link|Local/);
  }
});

test("one-button landing pages and vCard download", async ({ page, request }) => {
  await signIn(page, fresh(), "/dashboard/new");
  await page.getByRole("radio", { name: "Contact card" }).click();
  await page.getByLabel("First name").fill("Sara");
  await page.getByLabel("Company").fill("Najd Coffee");
  await page.getByLabel("Mobile").fill("+966 50 123 4567");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/created=1/);
  const path = new URL((await page.locator("a[href*='/r/']").first().getAttribute("href"))!).pathname;
  const html = await (await request.get(path)).text();
  expect(html).toContain("Save contact");
  const vcf = await request.get(path + "/vcf");
  expect(vcf.headers()["content-type"]).toContain("text/vcard");
  expect(await vcf.text()).toContain("TEL;TYPE=CELL:+966501234567");
});

test("Wi-Fi can only be static; static codes don't create short links", async ({ page }) => {
  await signIn(page, fresh(), "/dashboard/new");
  await page.getByRole("radio", { name: "Wi-Fi" }).click();
  await expect(page.getByRole("radio", { name: /Editable/ })).toBeDisabled();
  await page.getByLabel("Network name (SSID)").fill("Office");
  await page.getByLabel("Password").fill("secret123");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/created=1/);
  await expect(page.locator("a[href*='/r/']")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeEnabled();
});

test("F06 plan limit, duplicate, search; F07 downgrade makes newest read-only", async ({ page }) => {
  const email = fresh();
  await signIn(page, email);
  const make = async (n: number) => page.evaluate(async (n) => (await fetch("/api/codes", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `Promo ${n}`, type: "url", dynamic: true, data: { url: `https://example.com/p${n}` }, design: { fg: "#16131f", bg: "#ffffff", pattern: "square", corner: "square", frame: "none" } }) })).status, n);
  expect([await make(1), await make(2), await make(3)]).toEqual([200, 200, 200]);
  expect(await make(4)).toBe(400); // free = 3
  await page.goto("/dashboard");
  await page.getByLabel("Search codes").fill("Promo 2");
  await expect(page.locator("li", { hasText: "Promo" })).toHaveCount(1);
  await page.getByRole("button", { name: /Actions for Promo 2/ }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByRole("status").filter({ hasText: "editable codes" })).toContainText("3 editable codes");

  // upgrade (dev switch), then downgrade
  await page.goto("/dashboard/billing");
  await page.getByRole("button", { name: "Dev: pro" }).click();
  await expect(page.getByText("/ 25", { exact: false }).first()).toBeVisible();
  expect(await make(4)).toBe(200);
  await page.getByRole("button", { name: "Dev: free" }).click();
  await expect(page.getByText("/ 3", { exact: false }).first()).toBeVisible();
  const [u] = await sql`select id from "user" where email=${email}`;
  const rows = await sql`select name, read_only from qr_code where user_id=${u.id} order by created_at`;
  expect(rows.map((r) => r.read_only)).toEqual([false, false, false, true]);
});

test("F08 delete account removes everything", async ({ page }) => {
  const email = fresh();
  await signIn(page, email, "/dashboard/settings");
  await page.getByLabel(/to confirm/).fill(email);
  await page.getByRole("button", { name: /Delete my account/ }).click();
  await page.waitForURL((u) => u.pathname === "/");
  const r = await sql`select count(*)::int n from "user" where email=${email}`;
  expect(r[0].n).toBe(0);
});

test("dashboard requires sign-in and other users' codes are invisible", async ({ page, browser }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await signIn(page, fresh(), "/dashboard/new");
  await page.getByLabel("Destination URL").fill("example.com/private");
  await page.getByRole("button", { name: "Create QR code" }).click();
  await page.waitForURL(/created=1/);
  const codeUrl = page.url().split("?")[0];
  const other = await browser.newPage();
  await signIn(other, fresh());
  const res = await other.goto(codeUrl);
  expect(res?.status()).toBe(404);
  const api = await other.evaluate(async (id) => (await fetch(`/api/codes/${id}`, { method: "DELETE" })).status, codeUrl.split("/").pop());
  expect(api).toBe(404);
});
