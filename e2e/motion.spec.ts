import { test, expect } from "@playwright/test";
for (const [name, vp] of [["desk", { width: 1440, height: 900 }], ["mob", { width: 390, height: 844 }]] as const) {
  test(`motion frames ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.setViewportSize(vp);
    await page.goto("/");
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `/tmp/frames3/${name}-01-hero.png` });
    const H = await page.evaluate(() => document.body.scrollHeight);
    const stops = name === "desk" ? 14 : 18;
    for (let i = 1; i <= stops; i++) {
      await page.mouse.wheel(0, vp.height * 0.85);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `/tmp/frames3/${name}-${String(i + 1).padStart(2, "0")}.png` });
    }
    expect(errors).toEqual([]);
    console.log(name, "height", H);
  });
}
