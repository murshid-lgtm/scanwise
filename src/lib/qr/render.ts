// Pure SVG renderer. The same SVG is the live preview, the SVG download and the PNG source.
import QRCode from "qrcode";

export const PATTERNS = ["square", "soft", "liquid", "dots", "leaf", "diamond"] as const;
export const CORNERS = ["square", "soft", "round", "circle", "leaf", "target"] as const;
export const FRAMES = ["none", "bottom", "top", "outline"] as const;
export type Pattern = (typeof PATTERNS)[number];
export type Corner = (typeof CORNERS)[number];
export type Frame = (typeof FRAMES)[number];

export type Design = {
  fg: string;
  fg2?: string; // gradient end; empty = solid
  gradientAngle?: number;
  bg: string;
  transparent?: boolean;
  pattern: Pattern;
  corner: Corner;
  eyeColor?: string; // optional separate colour for the corner eyes
  frame: Frame;
  frameText?: string;
  frameColor?: string;
  logo?: string; // data URL
  logoSize?: number; // fraction of code width, 0.12–0.24
};

export const DEFAULT_DESIGN: Design = {
  fg: "#151310", bg: "#ffffff", pattern: "square", corner: "square", frame: "none",
  frameText: "SCAN ME", gradientAngle: 45, logoSize: 0.2,
};

export const PATTERN_LABELS: Record<Pattern, string> = {
  square: "Square", soft: "Soft", liquid: "Liquid", dots: "Dots", leaf: "Leaf", diamond: "Diamond",
};
export const CORNER_LABELS: Record<Corner, string> = {
  square: "Square", soft: "Soft", round: "Round", circle: "Circle", leaf: "Leaf", target: "Target",
};
export const FRAME_LABELS: Record<Frame, string> = { none: "None", bottom: "Label below", top: "Label above", outline: "Card" };

// ---------- colour helpers ----------
function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
export function luminance(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const isHex = (v: string) => !!hexToRgb(v);

/** Scannability check. Blocks low contrast and light-on-dark codes some phone cameras can't read. */
export function checkDesign(d: Design): { ok: boolean; message?: string } {
  const bg = d.transparent ? "#ffffff" : d.bg;
  const fgs = [d.fg, d.fg2, d.eyeColor].filter((c): c is string => !!c);
  for (const c of [...fgs, bg]) if (!isHex(c)) return { ok: false, message: "Use 6-digit hex colours like #1a1a2e." };
  const worst = Math.min(...fgs.map((c) => contrast(c, bg)));
  if (worst < 3)
    return { ok: false, message: `Not enough contrast (${worst.toFixed(1)}:1). Phones need at least 3:1 between the code and its background.` };
  if (fgs.some((c) => luminance(c) > luminance(bg)))
    return { ok: false, message: "Light code on a dark background doesn't scan on many phones. Make the code darker than its background." };
  return { ok: true };
}

// ---------- geometry ----------
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Rect path with individual corner radii (tl, tr, br, bl). */
function rectPath(x: number, y: number, w: number, h: number, [tl, tr, br, bl]: number[]) {
  return `M${r3(x + tl)} ${r3(y)}H${r3(x + w - tr)}${tr ? `A${tr} ${tr} 0 0 1 ${r3(x + w)} ${r3(y + tr)}` : ""}V${r3(y + h - br)}${br ? `A${br} ${br} 0 0 1 ${r3(x + w - br)} ${r3(y + h)}` : ""}H${r3(x + bl)}${bl ? `A${bl} ${bl} 0 0 1 ${r3(x)} ${r3(y + h - bl)}` : ""}V${r3(y + tl)}${tl ? `A${tl} ${tl} 0 0 1 ${r3(x + tl)} ${r3(y)}` : ""}Z`;
}
function circlePath(cx: number, cy: number, r: number) {
  return `M${r3(cx - r)} ${r3(cy)}a${r} ${r} 0 1 0 ${r3(2 * r)} 0a${r} ${r} 0 1 0 ${r3(-2 * r)} 0Z`;
}

function modulePath(p: Pattern, x: number, y: number, has: (dx: number, dy: number) => boolean) {
  switch (p) {
    case "square": return `M${x} ${y}h1v1h-1Z`;
    case "dots": return circlePath(x + 0.5, y + 0.5, 0.45);
    case "diamond": return `M${x + 0.5} ${y}L${x + 1} ${y + 0.5}L${x + 0.5} ${y + 1}L${x} ${y + 0.5}Z`;
    case "soft": return rectPath(x + 0.04, y + 0.04, 0.92, 0.92, [0.28, 0.28, 0.28, 0.28]);
    case "leaf": return rectPath(x, y, 1, 1, [0.5, 0, 0.5, 0]);
    case "liquid": {
      const up = has(0, -1), dn = has(0, 1), lf = has(-1, 0), rt = has(1, 0);
      const R = 0.5;
      return rectPath(x, y, 1, 1, [!up && !lf ? R : 0, !up && !rt ? R : 0, !dn && !rt ? R : 0, !dn && !lf ? R : 0]);
    }
  }
}

/** A 7x7 finder pattern (eye) at x,y, as a path using even-odd for the ring. */
function eyePath(c: Corner, x: number, y: number, which: "tl" | "tr" | "bl") {
  const ring = (r: number[], ri: number[]) => rectPath(x, y, 7, 7, r) + rectPath(x + 1, y + 1, 5, 5, ri);
  const ball = (r: number[]) => rectPath(x + 2, y + 2, 3, 3, r);
  // the leaf points away from the code's centre
  const leafOuter = which === "tl" ? [3.5, 0.6, 3.5, 0.6] : which === "tr" ? [0.6, 3.5, 0.6, 3.5] : [0.6, 3.5, 0.6, 3.5];
  const leafLeaf = which === "tl" ? [1.5, 0.3, 1.5, 0.3] : [0.3, 1.5, 0.3, 1.5];
  switch (c) {
    case "square": return { outer: ring([0, 0, 0, 0], [0, 0, 0, 0]), inner: ball([0, 0, 0, 0]) };
    case "soft": return { outer: ring([1.4, 1.4, 1.4, 1.4], [0.9, 0.9, 0.9, 0.9]), inner: ball([0.8, 0.8, 0.8, 0.8]) };
    case "round": return { outer: ring([2.6, 2.6, 2.6, 2.6], [1.8, 1.8, 1.8, 1.8]), inner: ball([1.5, 1.5, 1.5, 1.5]) };
    case "circle": return { outer: circlePath(x + 3.5, y + 3.5, 3.5) + circlePath(x + 3.5, y + 3.5, 2.5), inner: circlePath(x + 3.5, y + 3.5, 1.5) };
    case "leaf": return { outer: ring(leafOuter, leafOuter.map((v) => Math.max(0, v - 1))), inner: ball(leafLeaf) };
    case "target": return { outer: ring([0, 0, 0, 0], [0, 0, 0, 0]), inner: circlePath(x + 3.5, y + 3.5, 1.5) };
  }
}

const xmlEsc = (v: string) => v.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);

export type RenderResult = { svg: string; modules: number; ecLevel: string };

export function renderSvg(text: string, design: Partial<Design> = {}, opts: { size?: number } = {}): RenderResult {
  const d: Design = { ...DEFAULT_DESIGN, ...design };
  const ec = d.logo ? "H" : "M";
  const qr = QRCode.create(text || " ", { errorCorrectionLevel: ec });
  const n = qr.modules.size;
  const bits = qr.modules.data;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && !!bits[y * n + x];
  const quiet = 4;

  // logo excavation: clear modules under the logo box
  const logoFrac = Math.min(0.24, Math.max(0.12, d.logoSize ?? 0.2));
  const logoMods = d.logo ? Math.ceil((n * logoFrac) / 2) * 2 + (n % 2) : 0; // keep it centred
  const lStart = (n - logoMods) / 2;
  const inLogo = (x: number, y: number) => d.logo && x >= lStart - 0.5 && x < lStart + logoMods + 0.5 && y >= lStart - 0.5 && y < lStart + logoMods + 0.5;
  const inEye = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);

  let body = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (on(x, y) && !inEye(x, y) && !inLogo(x, y))
        body += modulePath(d.pattern, x + quiet, y + quiet, (dx, dy) => on(x + dx, y + dy) && !inEye(x + dx, y + dy));

  let eyesOuter = "", eyesInner = "";
  for (const [ex, ey, w] of [[0, 0, "tl"], [n - 7, 0, "tr"], [0, n - 7, "bl"]] as const) {
    const e = eyePath(d.corner, ex + quiet, ey + quiet, w);
    eyesOuter += e.outer;
    eyesInner += e.inner;
  }

  const code = n + quiet * 2;
  const framed = d.frame !== "none";
  const label = (d.frameText ?? "").trim().slice(0, 24);
  const frameColor = d.frameColor || d.fg;
  const band = framed ? Math.max(7, code * 0.2) : 0;
  const pad = d.frame === "outline" ? 2 : 0;
  const W = code + pad * 2;
  const H = code + band + pad * 2;
  const codeY = d.frame === "top" ? band : pad;
  const codeX = pad;

  const gradient = d.fg2 && isHex(d.fg2);
  const fill = gradient ? "url(#qrg)" : d.fg;
  const a = ((d.gradientAngle ?? 45) * Math.PI) / 180;
  const gx = 0.5 - Math.cos(a) / 2, gy = 0.5 - Math.sin(a) / 2;

  const parts: string[] = [];
  parts.push(`<defs>${gradient ? `<linearGradient id="qrg" x1="${r3(gx)}" y1="${r3(gy)}" x2="${r3(1 - gx)}" y2="${r3(1 - gy)}"><stop offset="0" stop-color="${d.fg}"/><stop offset="1" stop-color="${d.fg2}"/></linearGradient>` : ""}</defs>`);

  if (framed) {
    parts.push(`<rect x="0" y="0" width="${W}" height="${r3(H)}" rx="${d.frame === "outline" ? 3 : 2}" fill="${frameColor}"/>`);
    parts.push(`<rect x="${codeX + (d.frame === "outline" ? 0.6 : 0.8)}" y="${r3(codeY + (d.frame === "outline" ? 0.6 : 0.8))}" width="${r3(code - (d.frame === "outline" ? 1.2 : 1.6))}" height="${r3(code - (d.frame === "outline" ? 1.2 : 1.6))}" rx="1.6" fill="${d.transparent ? "#ffffff" : d.bg}"/>`);
    const ty = d.frame === "top" ? band / 2 : codeY + code + band / 2;
    // Size the label to the band, then hard-cap its width so no font (screen or print) can spill past the frame.
    const maxW = W * 0.82;
    const fs = Math.min(band * 0.44, maxW / Math.max(4, label.length * 0.66));
    const estW = label.length * fs * 0.7;
    const fit = estW > maxW * 0.92 ? ` textLength="${r3(maxW)}" lengthAdjust="spacingAndGlyphs"` : "";
    if (label) parts.push(`<text x="${r3(W / 2)}" y="${r3(ty)}" fill="${d.transparent ? "#ffffff" : d.bg}" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${r3(fs)}" text-anchor="middle" dominant-baseline="central" letter-spacing="${r3(fs * 0.04)}"${fit}>${xmlEsc(label)}</text>`);
  } else if (!d.transparent) {
    parts.push(`<rect width="${W}" height="${H}" fill="${d.bg}"/>`);
  }

  parts.push(`<g transform="translate(${codeX} ${r3(codeY)})">`);
  parts.push(`<path fill="${fill}" d="${body}"/>`);
  parts.push(`<path fill="${d.eyeColor || fill}" fill-rule="evenodd" d="${eyesOuter}"/>`);
  parts.push(`<path fill="${d.eyeColor || fill}" d="${eyesInner}"/>`);
  if (d.logo) {
    const lx = quiet + lStart, size = logoMods;
    parts.push(`<rect x="${r3(lx - 0.3)}" y="${r3(lx - 0.3)}" width="${r3(size + 0.6)}" height="${r3(size + 0.6)}" rx="1" fill="${d.transparent ? "#ffffff" : d.bg}"/>`);
    parts.push(`<image href="${xmlEsc(d.logo)}" x="${r3(lx + 0.3)}" y="${r3(lx + 0.3)}" width="${r3(size - 0.6)}" height="${r3(size - 0.6)}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  parts.push(`</g>`);

  const px = opts.size ?? 512;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${r3(H)}" width="${px}" height="${r3((px * H) / W)}" shape-rendering="geometricPrecision">${parts.join("")}</svg>`;
  return { svg, modules: n, ecLevel: ec };
}
