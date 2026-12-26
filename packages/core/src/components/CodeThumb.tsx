"use client";
import { useMemo } from "react";
import { renderSvg, type Design } from "@core/lib/qr/render";
export function CodeThumb({ text, design, dim }: { text: string; design: Design; dim?: boolean }) {
  const svg = useMemo(() => renderSvg(text, { ...design, frame: "none" }, { size: 120 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [text, design]);
  return <div aria-hidden className={`[&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${dim ? "opacity-35 grayscale" : ""}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}
