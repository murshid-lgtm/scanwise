import { test, expect } from "@playwright/test";
const MENU = "http://localhost:3001";

test("plans are requested on WhatsApp with 2 months free, and an admin switches them on", async ({ page }) => {
  await page.goto("/pricing");
  const sw = page.getByRole("link", { name: "Get Growth on WhatsApp" }).first();
  expect(decodeURIComponent((await sw.getAttribute("href"))!)).toContain("wa.me/97430629499?text=Hello! I'd like the ScanWise Growth plan, paid yearly (QAR 1,290 a year, 2 months free).");
  await page.goto(MENU);
  await expect(page.getByRole("radio", { name: "Yearly, 2 months free" })).toBeVisible();
  const tw = page.getByRole("link", { name: "Get Growth on WhatsApp" });
  expect(decodeURIComponent((await tw.getAttribute("href"))!)).toContain("Tablewise Growth plan, paid yearly (QAR 1,990 a year, 2 months free)");
  await page.getByRole("radio", { name: "Monthly" }).click();
  expect(decodeURIComponent((await tw.getAttribute("href"))!)).toContain("paid monthly (QAR 199 a month)");

  const email = `wa${Date.now()}@test.dev`;
  await page.goto(`/login?next=/dashboard/billing`);
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Upgrade by WhatsApp")).toBeVisible();
  const link = await page.getByRole("link", { name: "Get Starter on WhatsApp" }).getAttribute("href");
  expect(decodeURIComponent(link!)).toContain(`My account: ${email}`);
  await page.goto("/dashboard/admin");
  await expect(page.getByText("404")).toBeVisible();

  await page.context().clearCookies();
  await page.goto(`/login?next=/dashboard/admin`);
  await page.getByPlaceholder("you@example.com").fill("boss@test.dev");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Search customers").fill(email);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByLabel("Tablewise").selectOption("pro");
  await page.getByLabel("Paid until").fill("2027-12-31");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Saved plans for ${email}.`)).toBeVisible();
  await expect(page.getByLabel("Tablewise")).toHaveValue("pro");
});
