"use client";
import { renderSvg, type Design } from "@core/lib/qr/render";

function save(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const fileBase = (name: string) => (name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "qr-code").slice(0, 60);

export function downloadSvg(text: string, design: Partial<Design>, name: string) {
  const { svg } = renderSvg(text, design, { size: 1024 });
  save(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}`], { type: "image/svg+xml" }), `${fileBase(name)}.svg`);
}

export async function downloadPng(text: string, design: Partial<Design>, name: string, size: number) {
  const { svg } = renderSvg(text, design, { size });
  const img = new Image();
  img.decoding = "sync";
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error("render failed")); img.src = url; });
  const c = document.createElement("canvas");
  c.width = img.naturalWidth || size;
  c.height = img.naturalHeight || size;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  if (blob) save(blob, `${fileBase(name)}-${size}.png`);
}

/** Reads an uploaded image into a square-fitted 256px PNG data URL (keeps saved designs small, strips SVG scripts). */
export async function logoToDataUrl(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|svg\+xml|gif)$/.test(file.type)) throw new Error("Use a PNG, JPG, WebP or SVG image.");
  if (file.size > 5_000_000) throw new Error("That image is over 5 MB.");
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error("Couldn't read that image.")); img.src = url; });
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const w = img.naturalWidth || S, h = img.naturalHeight || S, k = Math.min(S / w, S / h);
  c.getContext("2d")!.drawImage(img, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/png");
}
