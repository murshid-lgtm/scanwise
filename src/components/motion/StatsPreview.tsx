"use client";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { EASE } from "./Reveal";

// Clearly-labelled example data: shows what the analytics screen looks like, not real usage.
const DAYS = [12, 18, 15, 22, 30, 26, 34, 41, 38, 45, 52, 48, 61, 57];
const DEVICES: [string, number][] = [["Phones", 86], ["Tablets", 9], ["Computers", 5]];

function Count({ to, inView }: { to: number; inView: boolean }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.4, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return <>{v.toLocaleString()}</>;
}

export function StatsPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const max = Math.max(...DAYS);
  const total = DAYS.reduce((a, b) => a + b, 0);
  return (
    <div ref={ref} className="rounded-xl bg-white p-6 shadow-pop ring-1 ring-ink/5 sm:p-8" aria-label="Example of the scan analytics screen, with sample data">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Table tent menu</p>
        <span className="chip bg-surface text-muted">Example data</span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-md bg-surface p-4"><p className="text-sm text-muted">Scans, last 14 days</p><p className="display mt-1 text-4xl"><Count to={total} inView={inView} /></p></div>
        <div className="rounded-md bg-accent p-4"><p className="text-sm text-ink/70">From phones</p><p className="display mt-1 text-4xl"><Count to={86} inView={inView} />%</p></div>
      </div>
      <div className="mt-6 flex h-36 items-end gap-1.5" aria-hidden>
        {DAYS.map((d, i) => (
          <motion.div key={i} className={`flex-1 rounded-t-md ${i === DAYS.length - 1 ? "bg-ink" : "bg-ink/15"}`} style={{ originY: 1 }}
            initial={reduce ? false : { scaleY: 0 }} animate={inView ? { scaleY: d / max } : undefined} transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.04 }}>
            <div className="h-36" />
          </motion.div>
        ))}
      </div>
      <ul className="mt-6 space-y-3">
        {DEVICES.map(([k, v], i) => (
          <li key={k} className="text-sm">
            <div className="mb-1.5 flex justify-between"><span>{k}</span><span className="text-muted">{v}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-surface"><motion.div className="h-full rounded-full bg-ink" initial={reduce ? false : { width: 0 }} animate={inView ? { width: `${v}%` } : undefined} transition={{ duration: 1, ease: EASE, delay: 0.5 + i * 0.1 }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
