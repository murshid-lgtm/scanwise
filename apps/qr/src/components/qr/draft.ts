"use client";
import type { QrData, QrType } from "@core/lib/qr/types";

/** Carries what a visitor typed in the public generator through sign-in to the editor. */
const KEY = "sw_draft";
export function saveDraft(type: QrType, data: QrData) {
  const d = { type, data, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {
    // a big PDF may not fit: keep the rest, they choose the file again
    try { const { file: _f, fileName: _n, fileSize: _s, ...rest } = data as Record<string, unknown>; void _f; void _n; void _s; localStorage.setItem(KEY, JSON.stringify({ ...d, data: rest })); } catch {}
  }
}
export function takeDraft(type: QrType): QrData | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    const d = raw ? (JSON.parse(raw) as { type: string; data: QrData; at: number }) : null;
    return d && d.type === type && Date.now() - d.at < 3600_000 ? d.data : null;
  } catch { return null; }
}
