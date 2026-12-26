"use client";
import { useState } from "react";
import { downloadPng, downloadSvg } from "./download";
import type { Design } from "@core/lib/qr/render";

const SIZES = [512, 1024, 2048, 4096];

export function DownloadButtons({ text, design, name, disabled }: { text: string | null; design: Partial<Design>; name: string; disabled?: boolean }) {
  const [size, setSize] = useState(1024);
  const [busy, setBusy] = useState(false);
  const off = disabled || !text;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-full bg-accent">
        <button type="button" className="btn-primary pr-3" disabled={off || busy}
          onClick={async () => { setBusy(true); try { await downloadPng(text!, design, name, size); } finally { setBusy(false); } }}>
          {busy ? "Preparing…" : "Download PNG"}
        </button>
        <label className="sr-only" htmlFor="png-size">PNG size</label>
        <select id="png-size" className="h-11 cursor-pointer rounded-r-full border-l border-ink/15 bg-transparent pl-2 pr-3 text-sm font-semibold disabled:opacity-45" value={size} onChange={(e) => setSize(+e.target.value)} disabled={off}>
          {SIZES.map((s) => <option key={s} value={s}>{s}px</option>)}
        </select>
      </div>
      <button type="button" className="btn-secondary" disabled={off} onClick={() => downloadSvg(text!, design, name)}>SVG for print</button>
    </div>
  );
}
