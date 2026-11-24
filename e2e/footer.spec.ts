import { test } from "@playwright/test";
test("footer + patterns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/"); await page.waitForTimeout(1500);
  await page.screenshot({ path: "/tmp/f-hero.png" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(2200);
  await page.screenshot({ path: "/tmp/f-footer.png" });
  const c = page.locator("footer canvas");
  const b = (await c.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.35, b.y + b.height * 0.5);
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/tmp/f-footer-hover.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "/tmp/f-footer-mob.png" });
});
