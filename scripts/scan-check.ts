import { Resvg } from "@resvg/resvg-js";
import jsQR from "jsqr";
import { RGBLuminanceSource, BinaryBitmap, HybridBinarizer, QRCodeReader, DecodeHintType } from "@zxing/library";
import { renderSvg, PATTERNS, CORNERS, FRAMES, type Design } from "../src/lib/qr/render";
import { staticPayload } from "../src/lib/qr/types";

const logo = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="#e11d48"/></svg>').toString("base64");
const texts = ["https://example.com/menu?table=12", "https://qr.example/r/aZ3kP9xQ2m", staticPayload("vcard", { firstName: "Sara", lastName: "Ali", org: "Najd Coffee", mobile: "+966501234567", email: "sara@najd.co", website: "najd.co", street: "King Fahd Rd", city: "Riyadh", note: "Open 7–11" }), staticPayload("wifi", { ssid: "Cafe;Guest", password: "p@ss:word", security: "WPA" })];
const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);
function zxing(px: Uint8Array, w: number, h: number) {
  const lum = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
  try { return new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(lum, w, h))), hints).getText(); } catch { return null; }
}
const stats = { both: 0, zx: 0, js: 0, none: 0 };
const failures: string[] = [];
function check(label: string, text: string, d: Partial<Design>, size = 600) {
  const { svg } = renderSvg(text, d, { size });
  const png = new Resvg(svg, { background: "#ffffff", fitTo: { mode: "width", value: size } }).render();
  const a = jsQR(new Uint8ClampedArray(png.pixels), png.width, png.height)?.data === text;
  const b = zxing(png.pixels, png.width, png.height) === text;
  if (a && b) stats.both++; else if (b) stats.zx++; else if (a) stats.js++; else { stats.none++; failures.push(label); }
}
for (const t of texts) for (const pattern of PATTERNS) for (const corner of CORNERS) {
  check(`${pattern}/${corner}`, t, { pattern, corner });
  check(`small ${pattern}/${corner}`, t, { pattern, corner }, 240);
}
for (const t of texts) for (const pattern of PATTERNS) for (const frame of FRAMES)
  check(`logo ${pattern}/${frame}`, t, { pattern, frame, logo, logoSize: 0.24, fg: "#1e3a8a", fg2: "#7c3aed", corner: "circle" });
console.log(stats, "unreadable:", [...new Set(failures)]);
process.exit(stats.none ? 1 : 0);
