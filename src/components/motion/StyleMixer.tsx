"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { renderSvg, PATTERNS, CORNERS, PATTERN_LABELS, CORNER_LABELS, type Design, type Pattern, type Corner } from "@/lib/qr/render";
import { QrField } from "@/components/site/QrField";
import { siteLink } from "@/lib/site";

const INKS = [
  { name: "Black", fg: "#18181b" }, { name: "Forest", fg: "#1f5135" }, { name: "Navy", fg: "#1d3a7a" },
  { name: "Plum", fg: "#5b1f6a" }, { name: "Brick", fg: "#a23b1c" },
];
const LABELS = ["None", "Scan for the menu", "Join our Wi-Fi", "Save my contact"];

function Choice<T extends string>({ items, value, onPick, label, render }: { items: readonly T[]; value: T; onPick: (v: T) => void; label: string; render: (v: T) => React.ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button key={it} type="button" role="radio" aria-checked={value === it} onClick={() => onPick(it)}
          className={`relative rounded-full px-3.5 py-2 text-sm font-medium shadow-[0_1px_2px_rgba(24,24,27,.06)] ring-1 transition-colors ${value === it ? "text-bg ring-transparent" : "bg-white text-ink ring-ink/[.06] hover:ring-ink/20"}`}>
          {value === it && <motion.span layoutId={`mix-${label}`} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="relative">{render(it)}</span>
        </button>
      ))}
    </div>
  );
}

/** Try the design options on a large code: every click re-renders the real thing. */
export function StyleMixer() {
  const reduce = useReducedMotion();
  const [pattern, setPattern] = useState<Pattern>("liquid");
  const [corner, setCorner] = useState<Corner>("round");
  const [ink, setInk] = useState(INKS[0].name);
  const [label, setLabel] = useState(LABELS[1]);
  const design: Partial<Design> = useMemo(() => ({
    pattern, corner, fg: INKS.find((i) => i.name === ink)!.fg,
    frame: label === "None" ? "none" : "bottom", frameText: label.toUpperCase(),
  }), [pattern, corner, ink, label]);
  const svg = useMemo(() => renderSvg(siteLink("/#styles"), design, { size: 360 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [design]);

  return (
    <div className="relative overflow-hidden rounded-stage bg-surface py-10 sm:py-14">
      <QrField cols={70} rows={30} seed={5} shape="dot" density={0.3} className="fade-edges absolute inset-0 h-full w-full text-ink/[.06]" />
      <div aria-hidden className="pointer-events-none absolute -right-20 top-1/2 size-[480px] -translate-y-1/2 rounded-full bg-accent/40 blur-[100px]" />
      <div className="wrap relative grid items-center gap-10 lg:grid-cols-[1fr_minmax(300px,400px)]">
      <div className="space-y-7">
        <div><p className="mb-3 font-semibold">Dots</p><Choice label="Dots" items={PATTERNS} value={pattern} onPick={setPattern} render={(v) => PATTERN_LABELS[v]} /></div>
        <div><p className="mb-3 font-semibold">Corners</p><Choice label="Corners" items={CORNERS} value={corner} onPick={setCorner} render={(v) => CORNER_LABELS[v]} /></div>
        <div>
          <p className="mb-3 font-semibold">Colour</p>
          <Choice label="Colour" items={INKS.map((i) => i.name)} value={ink} onPick={setInk}
            render={(v) => <span className="flex items-center gap-2"><span className="size-3.5 rounded-full ring-1 ring-white/40" style={{ background: INKS.find((i) => i.name === v)!.fg }} />{v}</span>} />
        </div>
        <div><p className="mb-3 font-semibold">Label</p><Choice label="Label" items={LABELS} value={label} onPick={setLabel} render={(v) => v} /></div>
        <p className="text-sm text-muted">Plus gradients, a separate corner colour and your own logo in the full editor. <Link href="/login?next=/dashboard/new" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">Open the editor</Link></p>
      </div>
      <div className="mx-auto w-full max-w-[420px]">
        <motion.div layout className="rounded-xl bg-white p-6 shadow-pop" animate={reduce ? undefined : { rotate: [0, -1.5, 0] }} transition={{ duration: 0.5 }} key={`${pattern}${corner}${ink}${label}`}>
          <div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        </motion.div>
      </div>
      </div>
    </div>
  );
}
