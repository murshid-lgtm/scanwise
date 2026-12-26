import { test, expect, devices } from "@playwright/test";
const MENU = "http://localhost:3001";
test.use({ ...devices["iPhone 13"], defaultBrowserType: "chromium" });

test("both apps install like apps and use bottom tabs on a phone", async ({ page, request }) => {
  for (const [base, start, name] of [["", "/dashboard", "ScanWise"], [MENU, "/restaurants", "Tablewise"]] as const) {
    const m = await (await request.get(`${base}/manifest.webmanifest`)).json();
    expect(m).toMatchObject({ name, display: "standalone", start_url: start });
    expect((await request.get(`${base}/icons/maskable-512.png`)).ok()).toBeTruthy();
    expect((await request.get(`${base}/sw.js`)).ok()).toBeTruthy();
  }
  await page.goto(`${MENU}/login?next=/restaurants`);
  await page.getByPlaceholder("you@example.com").fill(`m${Date.now()}@test.dev`);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/restaurants/);
  await page.getByLabel("Restaurant name").fill("Pearl Café");
  await page.getByRole("button", { name: "Create restaurant" }).click();
  await page.waitForURL(/\/restaurants\/[0-9a-f-]{36}\?ok=/);
  const tabs = page.getByRole("navigation", { name: "Main" });
  await expect(tabs.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: "/home/claude/shots/m-tw-today.png" });
  await tabs.getByRole("link", { name: "Menu" }).click();
  await expect(tabs.getByRole("link", { name: "Menu" })).toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: "/home/claude/shots/m-tw-menu.png" });
  await tabs.getByRole("link", { name: "Insights" }).click();
  await page.waitForURL(/insights/);
  await page.screenshot({ path: "/home/claude/shots/m-tw-insights.png" });

  await page.goto("/dashboard");
  const sw = page.getByRole("navigation", { name: "Main" });
  await expect(sw.getByRole("link", { name: "Codes" })).toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: "/home/claude/shots/m-sw-codes.png" });
  await sw.getByRole("link", { name: "New QR code" }).click();
  await page.waitForURL(/\/dashboard\/new/);
  await page.screenshot({ path: "/home/claude/shots/m-sw-new.png" });
});
