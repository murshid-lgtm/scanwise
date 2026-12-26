/**
 * Decorative patch of QR-style dots. Seeded so server and client render the same SVG.
 * Use it as a corner accent (it fades out from the chosen corner), not as a full background.
 */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const FADE = {
  tr: "radial-gradient(ellipse 100% 100% at 100% 0%, #000 0%, transparent 70%)",
  tl: "radial-gradient(ellipse 100% 100% at 0% 0%, #000 0%, transparent 70%)",
  br: "radial-gradient(ellipse 100% 100% at 100% 100%, #000 0%, transparent 70%)",
  bl: "radial-gradient(ellipse 100% 100% at 0% 100%, #000 0%, transparent 70%)",
} as const;

type Props = {
  corner?: keyof typeof FADE;
  cols?: number;
  rows?: number;
  density?: number;
  seed?: number;
  className?: string;
};

export function QrField({ corner = "tr", cols = 26, rows = 16, density = 0.42, seed = 7, className = "" }: Props) {
  const r = rng(seed);
  let d = "";
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      if (r() < density) d += `M${x + 0.5} ${y + 0.15}a.35 .35 0 1 1 0 .7a.35 .35 0 1 1 0-.7Z`;
  const pos = { tr: "right-0 top-0", tl: "left-0 top-0", br: "right-0 bottom-0", bl: "left-0 bottom-0" }[corner];
  return (
    <svg aria-hidden viewBox={`0 0 ${cols} ${rows}`} className={`pointer-events-none absolute ${pos} ${className}`}
      style={{ maskImage: FADE[corner], WebkitMaskImage: FADE[corner] }}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}
