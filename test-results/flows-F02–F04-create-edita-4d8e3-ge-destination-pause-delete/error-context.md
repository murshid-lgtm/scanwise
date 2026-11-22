# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: flows.spec.ts >> F02–F04 create editable code, scan it, change destination, pause, delete
- Location: e2e/flows.spec.ts:37:5

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'Saved ✓' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('button', { name: 'Saved ✓' }) with timeout 5000ms
  - waiting for getByRole('button', { name: 'Saved ✓' })

```

```yaml
- alert: Dashboard · Scanwise
- banner:
  - link "Scanwise":
    - /url: /
  - text: t17953629715629324@test.dev
  - button "Sign out"
- complementary:
  - navigation "Dashboard":
    - link "My codes":
      - /url: /dashboard
    - link "New code":
      - /url: /dashboard/new
    - link "Analytics":
      - /url: /dashboard/analytics
    - link "Plan & billing":
      - /url: /dashboard/billing
    - link "Settings":
      - /url: /dashboard/settings
  - paragraph: Free plan
  - paragraph: 1 of 3 editable codes
  - link "Upgrade":
    - /url: /dashboard/billing
- main:
  - link "← My codes":
    - /url: /dashboard
  - heading "Table menu" [level=1]
  - paragraph: Website · Editable · created Nov 22, 2026
  - button "Pause"
  - button "Duplicate"
  - button "Delete"
  - status: Your code is ready. Download it below — you can change where it goes any time.
  - navigation "Code sections":
    - link "Edit & download":
      - /url: /dashboard/codes/bc5d5324-281a-4867-a8d0-4fb0a850de71
    - link "Scans":
      - /url: /dashboard/codes/bc5d5324-281a-4867-a8d0-4fb0a850de71?tab=stats
  - heading "Content" [level=2]
  - text: Name (only you see this)
  - textbox "Name (only you see this)":
    - /placeholder: e.g. Table menu – Website
    - text: Table menu
  - text: Destination URL
  - textbox "Destination URL":
    - /placeholder: example.com/menu
    - text: https://example.com/menu-v2
  - paragraph: http:// or https:// only. We add https:// if it's missing.
  - paragraph: Changes apply to the next scan. The printed image stays the same.
  - heading "Design" [level=2]
  - group:
    - tablist "Design options":
      - tab "Pattern" [selected]
      - tab "Colours"
      - tab "Frame"
      - tab "Logo"
    - paragraph: Dots
    - radiogroup "Dot pattern":
      - radio "Square" [checked]:
        - img
        - text: Square
      - radio "Soft":
        - img
        - text: Soft
      - radio "Liquid":
        - img
        - text: Liquid
      - radio "Dots":
        - img
        - text: Dots
      - radio "Leaf":
        - img
        - text: Leaf
      - radio "Diamond":
        - img
        - text: Diamond
    - paragraph: Corners
    - radiogroup "Corner style":
      - radio "Square" [checked]:
        - img
        - text: Square
      - radio "Soft":
        - img
        - text: Soft
      - radio "Round":
        - img
        - text: Round
      - radio "Circle":
        - img
        - text: Circle
      - radio "Leaf":
        - img
        - text: Leaf
      - radio "Target":
        - img
        - text: Target
  - complementary:
    - img "QR code preview":
      - img
    - paragraph: Short link
    - link "localhost:3000/r/a1s7KHdwqa":
      - /url: http://localhost:3000/r/a1s7KHdwqa
    - button "Copy"
    - button "Save changes"
    - button "Download PNG"
    - text: PNG size
    - combobox "PNG size":
      - option "512px"
      - option "1024px" [selected]
      - option "2048px"
      - option "4096px"
    - button "SVG (print)"
```

# Test source

```ts
  1   | import { test, expect, type Page } from "@playwright/test";
  2   | import postgres from "postgres";
  3   | 
  4   | const sql = postgres("postgresql://qr:qr@localhost:5432/qrapp");
  5   | test.afterAll(() => sql.end());
  6   | 
  7   | async function signIn(page: Page, email: string, next = "/dashboard") {
  8   |   await page.goto(`/login?next=${encodeURIComponent(next)}`);
  9   |   await page.getByPlaceholder("you@example.com").fill(email);
  10  |   await page.getByRole("button", { name: "Sign in" }).click();
  11  |   await page.waitForURL((u) => u.pathname.startsWith(next));
  12  | }
  13  | const fresh = () => `t${Date.now()}${Math.floor(Math.random() * 1e4)}@test.dev`;
  14  | 
  15  | test("F01 instant static code: https added, bad scheme rejected, PNG + SVG download", async ({ page }) => {
  16  |   await page.goto("/");
  17  |   const url = page.getByLabel("Destination URL");
  18  |   await url.fill("javascript:alert(1)");
  19  |   await expect(page.locator("p[role=alert]")).toContainText("http");
  20  |   await url.fill("example.com/menu");
  21  |   await expect(page.getByRole("img", { name: "QR code preview" })).toBeVisible();
  22  |   const png = page.waitForEvent("download");
  23  |   await page.getByRole("button", { name: "Download PNG" }).click();
  24  |   expect((await png).suggestedFilename()).toMatch(/\.png$/);
  25  |   const svg = page.waitForEvent("download");
  26  |   await page.getByRole("button", { name: "SVG (print)" }).click();
  27  |   expect((await svg).suggestedFilename()).toMatch(/\.svg$/);
  28  | });
  29  | 
  30  | test("F01b Wi-Fi type page works without an account", async ({ page }) => {
  31  |   await page.goto("/qr/wifi");
  32  |   await page.getByLabel("Network name (SSID)").fill("Cafe-Guest");
  33  |   await page.getByLabel("Password").fill("hunter22");
  34  |   await expect(page.getByRole("img", { name: "QR code preview" })).toBeVisible();
  35  | });
  36  | 
  37  | test("F02–F04 create editable code, scan it, change destination, pause, delete", async ({ page, request }) => {
  38  |   await signIn(page, fresh(), "/dashboard/new");
  39  |   await page.getByLabel("Name").fill("Table menu");
  40  |   await page.getByLabel("Destination URL").fill("example.com/menu-v1");
  41  |   await page.getByRole("tab", { name: "Colours" }).click();
  42  |   await page.locator("#c-fg").fill("#eeeeee"); // too light
  43  |   await expect(page.locator("main [role=alert], aside [role=alert]").first()).toContainText("contrast");
  44  |   await page.locator("#c-fg").fill("#3b1fd1");
  45  |   await page.getByRole("button", { name: "Create QR code" }).click();
  46  |   await page.waitForURL(/\/dashboard\/codes\/.+created=1/);
  47  |   const short = await page.locator("a[href*='/r/']").first().getAttribute("href");
  48  |   expect(short).toMatch(/\/r\/[0-9A-Za-z]{10}$/);
  49  |   const path = new URL(short!).pathname;
  50  | 
  51  |   // scan: single 302 to destination, scan recorded, bot counted apart
  52  |   let r = await request.get(path, { maxRedirects: 0, headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1" } });
  53  |   expect(r.status()).toBe(302);
  54  |   expect(r.headers()["location"]).toBe("https://example.com/menu-v1");
  55  |   await request.get(path, { maxRedirects: 0, headers: { "user-agent": "facebookexternalhit/1.1" } });
  56  | 
  57  |   // change destination; printed link unchanged
  58  |   await page.getByLabel("Destination URL").fill("https://example.com/menu-v2");
  59  |   await page.getByRole("button", { name: "Save changes" }).click();
> 60  |   await expect(page.getByRole("button", { name: "Saved ✓" })).toBeVisible();
      |                                                               ^ Error: expect(locator).toBeVisible() failed
  61  |   r = await request.get(path, { maxRedirects: 0 });
  62  |   expect(r.headers()["location"]).toBe("https://example.com/menu-v2");
  63  | 
  64  |   // analytics show human scans only
  65  |   await page.getByRole("link", { name: "Scans" }).click();
  66  |   await expect(page.locator("text=Bots & previews").locator("..")).toContainText("1");
  67  | 
  68  |   // pause -> inactive page
  69  |   await page.getByRole("button", { name: "Pause" }).click();
  70  |   await expect(page.getByText("Paused: people who scan it")).toBeVisible();
  71  |   r = await request.get(path, { maxRedirects: 0 });
  72  |   expect(r.status()).toBe(200);
  73  |   expect(await r.text()).toContain("switched off");
  74  | 
  75  |   // delete -> removed page, slug not reused
  76  |   await page.getByRole("button", { name: "Delete" }).click();
  77  |   await page.getByRole("button", { name: "Yes, delete" }).click();
  78  |   await page.waitForURL("**/dashboard");
  79  |   r = await request.get(path, { maxRedirects: 0 });
  80  |   expect(r.status()).toBe(410);
  81  | });
  82  | 
  83  | test("destination rules block private addresses and own short links", async ({ page }) => {
  84  |   await signIn(page, fresh(), "/dashboard/new");
  85  |   for (const bad of ["http://192.168.1.1/admin", "http://localhost:3000/r/abc"]) {
  86  |     await page.getByLabel("Destination URL").fill(bad);
  87  |     await page.getByRole("button", { name: "Create QR code" }).click();
  88  |     await expect(page.locator("aside [role=alert]").last()).toContainText(/private|short link|Local/);
  89  |   }
  90  | });
  91  | 
  92  | test("one-button landing pages and vCard download", async ({ page, request }) => {
  93  |   await signIn(page, fresh(), "/dashboard/new");
  94  |   await page.getByRole("radio", { name: "Contact card" }).click();
  95  |   await page.getByLabel("First name").fill("Sara");
  96  |   await page.getByLabel("Company").fill("Najd Coffee");
  97  |   await page.getByLabel("Mobile").fill("+966 50 123 4567");
  98  |   await page.getByRole("button", { name: "Create QR code" }).click();
  99  |   await page.waitForURL(/created=1/);
  100 |   const path = new URL((await page.locator("a[href*='/r/']").first().getAttribute("href"))!).pathname;
  101 |   const html = await (await request.get(path)).text();
  102 |   expect(html).toContain("Save contact");
  103 |   const vcf = await request.get(path + "/vcf");
  104 |   expect(vcf.headers()["content-type"]).toContain("text/vcard");
  105 |   expect(await vcf.text()).toContain("TEL;TYPE=CELL:+966501234567");
  106 | });
  107 | 
  108 | test("Wi-Fi can only be static; static codes don't create short links", async ({ page }) => {
  109 |   await signIn(page, fresh(), "/dashboard/new");
  110 |   await page.getByRole("radio", { name: "Wi-Fi" }).click();
  111 |   await expect(page.getByRole("radio", { name: /Editable/ })).toBeDisabled();
  112 |   await page.getByLabel("Network name (SSID)").fill("Office");
  113 |   await page.getByLabel("Password").fill("secret123");
  114 |   await page.getByRole("button", { name: "Create QR code" }).click();
  115 |   await page.waitForURL(/created=1/);
  116 |   await expect(page.locator("a[href*='/r/']")).toHaveCount(0);
  117 |   await expect(page.getByRole("button", { name: "Download PNG" })).toBeEnabled();
  118 | });
  119 | 
  120 | test("F06 plan limit, duplicate, search; F07 downgrade makes newest read-only", async ({ page }) => {
  121 |   const email = fresh();
  122 |   await signIn(page, email);
  123 |   const make = async (n: number) => page.evaluate(async (n) => (await fetch("/api/codes", { method: "POST", headers: { "Content-Type": "application/json" },
  124 |     body: JSON.stringify({ name: `Promo ${n}`, type: "url", dynamic: true, data: { url: `https://example.com/p${n}` }, design: { fg: "#16131f", bg: "#ffffff", pattern: "square", corner: "square", frame: "none" } }) })).status, n);
  125 |   expect([await make(1), await make(2), await make(3)]).toEqual([200, 200, 200]);
  126 |   expect(await make(4)).toBe(400); // free = 3
  127 |   await page.goto("/dashboard");
  128 |   await page.getByLabel("Search codes").fill("Promo 2");
  129 |   await expect(page.locator("li", { hasText: "Promo" })).toHaveCount(1);
  130 |   await page.getByRole("button", { name: "Duplicate" }).click();
  131 |   await expect(page.getByRole("status")).toContainText("3 editable codes");
  132 | 
  133 |   // upgrade (dev switch), then downgrade
  134 |   await page.goto("/dashboard/billing");
  135 |   await page.getByRole("button", { name: "Dev: pro" }).click();
  136 |   await expect(page.getByText("0 / 25").or(page.getByText("3 / 25"))).toBeVisible();
  137 |   expect(await make(4)).toBe(200);
  138 |   await page.getByRole("button", { name: "Dev: free" }).click();
  139 |   await expect(page.getByText("4 / 3")).toBeVisible();
  140 |   const [u] = await sql`select id from "user" where email=${email}`;
  141 |   const rows = await sql`select name, read_only from qr_code where user_id=${u.id} order by created_at`;
  142 |   expect(rows.map((r) => r.read_only)).toEqual([false, false, false, true]);
  143 | });
  144 | 
  145 | test("F08 delete account removes everything", async ({ page }) => {
  146 |   const email = fresh();
  147 |   await signIn(page, email, "/dashboard/settings");
  148 |   await page.getByLabel(/to confirm/).fill(email);
  149 |   await page.getByRole("button", { name: /Delete my account/ }).click();
  150 |   await page.waitForURL((u) => u.pathname === "/");
  151 |   const r = await sql`select count(*)::int n from "user" where email=${email}`;
  152 |   expect(r[0].n).toBe(0);
  153 | });
  154 | 
  155 | test("dashboard requires sign-in and other users' codes are invisible", async ({ page, browser }) => {
  156 |   await page.goto("/dashboard");
  157 |   await expect(page).toHaveURL(/\/login/);
  158 |   await signIn(page, fresh(), "/dashboard/new");
  159 |   await page.getByLabel("Destination URL").fill("example.com/private");
  160 |   await page.getByRole("button", { name: "Create QR code" }).click();
```