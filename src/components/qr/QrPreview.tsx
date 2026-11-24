"use client";
import { useMemo } from "react";
import { renderSvg, type Design } from "@/lib/qr/render";

/** Printer's crop marks at the four corners: the preview is the thing you'll print. */
function CropMarks() {
  const m = "pointer-events-none absolute size-3 border-ink/60";
  return (
    <>
      <span aria-hidden className={`${m} -left-3 -top-3 border-r border-b`} />
      <span aria-hidden className={`${m} -right-3 -top-3 border-l border-b`} />
      <span aria-hidden className={`${m} -bottom-3 -left-3 border-r border-t`} />
      <span aria-hidden className={`${m} -bottom-3 -right-3 border-l border-t`} />
    </>
  );
}

export function QrPreview({ text, design, empty, label = "QR code preview", caption }: { text: string | null; design: Partial<Design>; empty?: string; label?: string; caption?: string }) {
  const svg = useMemo(() => (text ? renderSvg(text, design, { size: 320 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"') : null), [text, design]);
  return (
    <figure className="m-3">
      <div className="relative">
        <CropMarks />
        {svg ? (
          <div className="relative overflow-hidden bg-white p-3 shadow-paper">
            <div role="img" aria-label={label} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            {/* A printer-head sweep each time the code changes, so you see it update. */}
            <span key={`${text}${JSON.stringify(design).length}`} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[10%] animate-[scanline_.9s_cubic-bezier(.22,1,.36,1)_1_both] bg-gradient-to-b from-transparent via-accent/25 to-accent/60 [border-bottom:2px_solid_var(--color-accent)]" />
          </div>
        ) : (
          <div role="img" aria-label="Empty QR preview" className="grid aspect-square w-full place-items-center bg-white p-8 text-center text-sm text-muted shadow-paper">
            <span className="max-w-[16ch]">{empty ?? "Your code appears here as you type"}</span>
          </div>
        )}
      </div>
      {caption && <figcaption className="spec mt-5 truncate text-center">{caption}</figcaption>}
    </figure>
  );
}
