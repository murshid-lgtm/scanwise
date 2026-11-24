/**
 * Decorative background made of QR code parts: a grid of rounded modules and the three square
 * "finder" corners every code has. Deterministic (seeded), so server and client render the same SVG.
 */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

type Props = {
  cols?: number;
  rows?: number;
  density?: number; // 0–1 share of modules switched on
  color?: string;
  seed?: number;
  eyes?: boolean;
  className?: string;
  shape?: "soft" | "dot";
};

export function QrField({ cols = 48, rows = 24, density = 0.38, color = "currentColor", seed = 7, eyes = true, className = "", shape = "soft" }: Props) {
  const r = rng(seed);
  const finders = eyes
    ? [[2, 2], [cols - 9, 3], [Math.round(cols * 0.42), rows - 9]].filter(([x, y]) => x >= 0 && y >= 0 && x + 7 <= cols && y + 7 <= rows)
    : [];
  const inFinder = (x: number, y: number) => finders.some(([fx, fy]) => x >= fx - 1 && x < fx + 8 && y >= fy - 1 && y < fy + 8);
  let d = "";
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (inFinder(x, y) || r() > density) continue;
      d += shape === "dot"
        ? `M${x + 0.5} ${y + 0.12}a.38 .38 0 1 1 0 .76a.38 .38 0 1 1 0-.76Z`
        : `M${x + 0.3} ${y + 0.08}h.4a.22 .22 0 0 1 .22 .22v.4a.22 .22 0 0 1-.22 .22h-.4a.22 .22 0 0 1-.22-.22v-.4a.22 .22 0 0 1 .22-.22Z`;
    }
  return (
    <svg aria-hidden viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="xMidYMid slice" className={`pointer-events-none ${className}`}>
      <path d={d} fill={color} />
      {finders.map(([x, y]) => (
        <g key={`${x}-${y}`} fill={color}>
          <path fillRule="evenodd" d={`M${x + 1.6} ${y}h3.8a1.6 1.6 0 0 1 1.6 1.6v3.8a1.6 1.6 0 0 1-1.6 1.6h-3.8a1.6 1.6 0 0 1-1.6-1.6v-3.8a1.6 1.6 0 0 1 1.6-1.6ZM${x + 1.9} ${y + 1}a.9 .9 0 0 0-.9 .9v3.2a.9 .9 0 0 0 .9 .9h3.2a.9 .9 0 0 0 .9-.9v-3.2a.9 .9 0 0 0-.9-.9Z`} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.8} />
        </g>
      ))}
    </svg>
  );
}
