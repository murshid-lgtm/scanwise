"use client";
import { useMemo } from "react";
import { renderSvg, type Design } from "@/lib/qr/render";

export function QrPreview({ text, design, empty, label = "QR code preview" }: { text: string | null; design: Partial<Design>; empty?: string; label?: string }) {
  const svg = useMemo(() => (text ? renderSvg(text, design, { size: 320 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"') : null), [text, design]);
  if (!svg)
    return (
      <div role="img" aria-label="Empty QR preview" className="aspect-square w-full grid place-items-center rounded-md border-2 border-dashed border-border bg-surface text-center text-sm text-muted p-6">
        {empty ?? "Your QR code shows up here"}
      </div>
    );
  return <div role="img" aria-label={label} className="w-full [&>svg]:block [&>svg]:w-full [&>svg]:h-auto" dangerouslySetInnerHTML={{ __html: svg }} />;
}
