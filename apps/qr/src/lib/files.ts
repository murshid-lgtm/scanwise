import "server-only";
import { db, codeFiles } from "@core/db";

export const MAX_PDF = 3 * 1024 * 1024;

/** Checks a "data:application/pdf;base64,…" upload. Returns the base64 body and size, or an error. */
export function readPdf(file: { name: string; data: string } | undefined): { ok: true; name: string; b64: string; size: number } | { ok: false; error: string } {
  if (!file) return { ok: false, error: "Choose a PDF file." };
  const m = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(file.data);
  if (!m) return { ok: false, error: "That file isn't a PDF." };
  const buf = Buffer.from(m[1], "base64");
  if (buf.subarray(0, 5).toString("latin1") !== "%PDF-") return { ok: false, error: "That file isn't a PDF." };
  if (buf.length > MAX_PDF) return { ok: false, error: "The PDF is over 3 MB. Save a smaller version (File → Reduce size) and try again." };
  return { ok: true, name: file.name.replace(/[^\w .()-]/g, "").slice(0, 120) || "document.pdf", b64: m[1], size: buf.length };
}

export async function saveCodeFile(codeId: string, f: { name: string; b64: string; size: number }) {
  await db.insert(codeFiles).values({ codeId, name: f.name, mime: "application/pdf", size: f.size, data: f.b64 })
    .onConflictDoUpdate({ target: codeFiles.codeId, set: { name: f.name, size: f.size, data: f.b64, updatedAt: new Date() } });
}
