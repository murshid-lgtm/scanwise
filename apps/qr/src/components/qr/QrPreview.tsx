"use client";
import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { renderSvg, type Design } from "@core/lib/qr/render";

/** Live preview. Each time the content changes, the new code opens out from the centre so you can see it update. */
export function QrPreview({ text, design, empty, label = "QR code preview", caption, className = "" }: { text: string | null; design: Partial<Design>; empty?: string; label?: string; caption?: string; className?: string }) {
  const reduce = useReducedMotion();
  const svg = useMemo(() => (text ? renderSvg(text, design, { size: 320 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"') : null), [text, design]);
  return (
    <figure className={className}>
      <div className="relative rounded-xl bg-white p-4 shadow-paper ring-1 ring-ink/5">
        {svg ? (
          <motion.div key={text} role="img" aria-label={label} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            initial={reduce ? false : { clipPath: "circle(0% at 50% 50%)", scale: 0.94 }} animate={{ clipPath: "circle(75% at 50% 50%)", scale: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} dangerouslySetInnerHTML={{ __html: svg }} />
        ) : (
          <div role="img" aria-label="Empty QR preview" className="grid aspect-square w-full place-items-center rounded-lg border-2 border-dashed border-ink/10 p-8 text-center text-sm text-muted">
            <span className="max-w-[16ch]">{empty ?? "Your code appears here as you type"}</span>
          </div>
        )}
      </div>
      {caption && <figcaption className="spec mt-3 truncate text-center">{caption}</figcaption>}
    </figure>
  );
}
