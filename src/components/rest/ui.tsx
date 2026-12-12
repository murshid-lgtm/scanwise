"use client";
import { useFormStatus } from "react-dom";
import { useRef, useState } from "react";

export function Submit({ children, className = "btn-primary", pending = "Saving…" }: { children: React.ReactNode; className?: string; pending?: string }) {
  const { pending: busy } = useFormStatus();
  return <button type="submit" className={className} disabled={busy}>{busy ? pending : children}</button>;
}

/** A submit button that asks first. */
export function ConfirmSubmit({ children, message, className = "btn-ghost btn-sm text-danger" }: { children: React.ReactNode; message: string; className?: string }) {
  return <button type="submit" className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}

/** Picks an image, shrinks it in the browser, and puts a data URL in a hidden input. */
export function ImageInput({ name, current, max = 900, label = "Photo" }: { name: string; current?: string | null; max?: number; label?: string }) {
  const [val, setVal] = useState<string>("");
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const ref = useRef<HTMLInputElement>(null);
  async function pick(f: File) {
    const img = await createImageBitmap(f);
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/jpeg", 0.8);
    setVal(url); setPreview(url);
  }
  return (
    <div className="flex items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview ? <img src={preview} alt="" className="size-20 rounded-lg object-cover ring-1 ring-border" /> : <div className="grid size-20 place-items-center rounded-lg bg-surface text-xs text-muted">No {label.toLowerCase()}</div>}
      <div className="flex flex-wrap gap-2">
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={label} onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
        <button type="button" className="btn-secondary btn-sm" onClick={() => ref.current?.click()}>{preview ? "Change" : "Upload"} {label.toLowerCase()}</button>
        {preview && <button type="button" className="btn-ghost btn-sm" onClick={() => { setVal("remove"); setPreview(null); }}>Remove</button>}
      </div>
      <input type="hidden" name={name} value={val} />
    </div>
  );
}

export function PrintButton({ label = "Print" }: { label?: string }) {
  return <button type="button" className="btn-dark print:hidden" onClick={() => window.print()}>{label}</button>;
}
