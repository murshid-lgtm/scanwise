// Renders the app icons (home screen, splash, maskable) from the two marks. Run: node tools/make-icons.mjs
import { chromium } from "@playwright/test";
const glyph = {
  qr: `<rect x="6" y="6" width="16" height="16" rx="5" fill="none" stroke="#fff" stroke-width="2.6"/><rect x="10.5" y="10.5" width="7" height="7" rx="2" fill="#c8f031"/>`,
  menu: `<circle cx="14" cy="14" r="6.6" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="14" cy="14" r="2.9" fill="#c8f031"/><rect x="2.9" y="10" width="2.5" height="8" rx="1.25" fill="#fff"/><rect x="22.6" y="10" width="2.5" height="8" rx="1.25" fill="#fff"/>`,
};
// full-bleed square: the phone rounds the corners itself. scale = how much of the tile the glyph fills
const svg = (app, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><rect width="28" height="28" fill="#18181b"/><g transform="translate(14 14) scale(${scale}) translate(-14 -14)">${glyph[app]}</g></svg>`;
const out = [["icon-192.png", 192, 0.86], ["icon-512.png", 512, 0.86], ["maskable-512.png", 512, 0.68], ["apple-touch-icon.png", 180, 0.86]];
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage();
for (const app of ["qr", "menu"]) for (const [name, size, scale] of out) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0">${svg(app, scale).replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: `apps/${app}/public/icons/${name}`, clip: { x: 0, y: 0, width: size, height: size } });
}
await b.close();
