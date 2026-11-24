import { test } from "@playwright/test";

const UAS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
];

test("app screens", async ({ page, request }) => {
  test.setTimeout(120_000);
  const out = process.env.OUT || "/tmp/app/";
  const email = `shots${Date.now()}@test.dev`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login?next=/dashboard");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname === "/dashboard");
  await page.screenshot({ path: out + "01-empty.png", fullPage: true });

  const mk = (name: string, type: string, dynamic: boolean, data: Record<string, string>) =>
    page.evaluate(async (b) => { const r = await fetch("/api/codes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); const j = await r.json(); if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j)); return j.id as string; },
      { name, type, dynamic, data, design: { fg: "#18181b", bg: "#ffffff", pattern: "liquid", corner: "round", frame: "none" } });
  const id = await mk("Kenza website", "url", true, { url: "https://kenzaservices.example/about" });
  await mk("Table menu – branch 2", "url", true, { url: "https://najd-cafe.example/menu" });
  await mk("Guest Wi-Fi", "wifi", false, { ssid: "Guest", password: "welcome123", security: "WPA" });

  await page.goto(`/dashboard/codes/${id}`);
  const short = await page.locator("a[href*='/r/']").first().getAttribute("href");
  for (let i = 0; i < 24; i++)
    await request.get(new URL(short!).pathname, { maxRedirects: 0, headers: { "user-agent": UAS[i % 3], "x-vercel-ip-country": ["SA", "QA", "AE", "SA"][i % 4] } });

  const shots: [string, string][] = [
    ["/dashboard", "02-list"], ["/dashboard/new", "03-new"], [`/dashboard/codes/${id}`, "04-code"],
    [`/dashboard/codes/${id}?tab=stats`, "05-stats"], ["/dashboard/analytics", "06-analytics"],
    ["/dashboard/billing", "07-billing"], ["/dashboard/settings", "08-settings"],
  ];
  for (const [url, name] of shots) {
    await page.goto(url);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${out}${name}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await page.waitForTimeout(700);
  await page.screenshot({ path: out + "09-list-mobile.png", fullPage: true });
  await page.goto(`/dashboard/codes/${id}`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: out + "10-code-mobile.png", fullPage: true });
});
