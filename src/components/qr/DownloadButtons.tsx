"use client";
import { useState } from "react";
import { downloadPng, downloadSvg } from "./download";
import type { Design } from "@/lib/qr/render";

const SIZES = [512, 1024, 2048, 4096];

export function DownloadButtons({ text, design, name, disabled }: { text: string | null; design: Partial<Design>; name: string; disabled?: boolean }) {
  const [size, setSize] = useState(1024);
  const [busy, setBusy] = useState(false);
  const off = disabled || !text;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex">
        <button type="button" className="btn-primary rounded-r-none" disabled={off || busy}
          onClick={async () => { setBusy(true); try { await downloadPng(text!, design, name, size); } finally { setBusy(false); } }}>
          {busy ? "Preparing…" : "Download PNG"}
        </button>
        <label className="sr-only" htmlFor="png-size">PNG size</label>
        <select id="png-size" className="h-10 rounded-r-md border border-l-0 border-border bg-bg px-2 text-sm font-semibold" value={size} onChange={(e) => setSize(+e.target.value)} disabled={off}>
          {SIZES.map((s) => <option key={s} value={s}>{s}px</option>)}
        </select>
      </div>
      <button type="button" className="btn-secondary" disabled={off} onClick={() => downloadSvg(text!, design, name)}>SVG (print)</button>
    </div>
  );
}
