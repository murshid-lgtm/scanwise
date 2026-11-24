"use client";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, useReducedMotion } from "motion/react";
import { renderSvg } from "@/lib/qr/render";
import { EASE } from "./Reveal";
import { QrField } from "@/components/site/QrField";
import { siteLink } from "@/lib/site";

const SHORT = "sw.example/r/x7Kq2";
// A fictional café, used to show one printed code pointing at four different things over a year.
const STEPS = [
  { when: "Week 1", title: "The flyer goes up", body: "500 copies on every table. The code points at the autumn menu.", dest: "najd-cafe.example/autumn" },
  { when: "Week 9", title: "The menu changes", body: "Paste the new link and save. The next scan opens the winter menu. Nothing is reprinted.", dest: "najd-cafe.example/winter" },
  { when: "1 January", title: "You close for the holiday", body: "Point the same code at a notice with your reopening date, then switch it back on the 4th.", dest: "najd-cafe.example/holiday" },
  { when: "Spring", title: "The campaign ends", body: "Pause it. Anyone who finds an old flyer sees a polite “switched off” page instead of an error.", dest: "Paused" },
];

function Screen({ step }: { step: number }) {
  if (step === 0 || step === 1) {
    const items = step === 0 ? [["Pumpkin latte", "18"], ["Fig toast", "24"], ["Cardamom bun", "12"], ["Date cold brew", "21"]] : [["Saffron hot chocolate", "22"], ["Lentil soup", "26"], ["Kunafa slice", "19"], ["Ginger tea", "14"]];
    return (
      <div className="flex h-full flex-col">
        <div className={`h-24 shrink-0 ${step === 0 ? "bg-[linear-gradient(135deg,#f6b25c,#e07a35)]" : "bg-[linear-gradient(135deg,#7fa6cf,#3f5f86)]"}`} />
        <div className="p-4">
          <p className="text-[10px] font-semibold text-muted">Najd Café</p>
          <p className="display mt-0.5 text-[22px]">{step === 0 ? "Autumn menu" : "Winter menu"}</p>
          <ul className="mt-3 divide-y divide-ink/10 text-[12px]">
            {items.map(([n, p]) => <li key={n} className="flex justify-between py-2"><span>{n}</span><span className="text-muted">{p}</span></li>)}
          </ul>
        </div>
      </div>
    );
  }
  if (step === 2)
    return (
      <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_50%_30%,#f1fbd3,#fff_70%)] p-5 text-center">
        <div>
          <p className="display text-[52px] leading-none">1–3</p>
          <p className="display-sm mt-1 text-xl">January</p>
          <p className="mx-auto mt-3 max-w-[18ch] text-[12px] text-muted">Closed for the holiday. Back on the 4th with the coffee on.</p>
        </div>
      </div>
    );
  return (
    <div className="grid h-full place-items-center p-5 text-center">
      <div>
        <div className="mx-auto grid size-10 place-items-center rounded-full bg-surface"><span className="h-0.5 w-4 rounded bg-ink/40" /></div>
        <p className="mt-3 text-[14px] font-semibold">This code is switched off</p>
        <p className="mt-1 text-[11px] text-muted">The owner has paused it for now.</p>
      </div>
    </div>
  );
}

export function PinnedDemo() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length * 0.999)))));
  const flyerRotate = useTransform(scrollYProgress, [0, 1], [-6, 2]);
  const phoneY = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const glowX = useTransform(scrollYProgress, [0, 1], ["35%", "65%"]);
  const qr = useMemo(() => renderSvg(siteLink("/#how"), { pattern: "liquid", corner: "round", fg: "#18181b" }, { size: 200 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), []);
  const s = STEPS[step];

  return (
    <section ref={ref} id="how" aria-label="How an editable code works over one year" className="relative px-3 sm:px-4" style={{ height: `${STEPS.length * 85 + 60}vh` }}>
      <div className="sticky top-0 flex h-dvh flex-col py-3 sm:py-4">
        <div className="ink-sheen relative mx-auto flex w-full max-w-[1400px] flex-1 overflow-hidden rounded-stage text-white">
          <QrField cols={72} rows={36} seed={23} density={0.32} className="fade-edges absolute inset-0 h-full w-full text-white/[.05]" />
          <motion.div aria-hidden className="pointer-events-none absolute top-1/2 size-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-[120px]" style={{ left: reduce ? "60%" : glowX }} />

          <div className="relative mx-auto grid w-full max-w-6xl content-center gap-8 px-5 pb-8 pt-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14 lg:pt-16">
            {/* Timeline */}
            <div className="order-2 lg:order-1">
              <h2 className="display text-[clamp(34px,4.4vw,60px)]">One printed code.<br /><span className="text-white/45">Four jobs in a year.</span></h2>
              <ol className="mt-8 space-y-1">
                {STEPS.map((x, i) => {
                  const on = i === step;
                  return (
                    <li key={x.when} className={`relative rounded-lg pl-5 transition-colors duration-500 ${on ? "bg-white/[.06]" : "hidden lg:block"}`}>
                      <span aria-hidden className="absolute bottom-3 left-0 top-3 w-1 overflow-hidden rounded-full bg-white/10">
                        <motion.span className="block w-full rounded-full bg-accent" initial={false} animate={{ height: i <= step ? "100%" : "0%" }} transition={{ duration: 0.5, ease: EASE }} />
                      </span>
                      <div className="flex items-baseline gap-3 py-3 pr-4">
                        <span className={`w-20 shrink-0 text-sm transition-colors duration-500 ${on ? "font-semibold text-accent" : "text-white/40"}`}>{x.when}</span>
                        <span className={`text-lg font-semibold transition-colors duration-500 ${on ? "text-white" : "text-white/40"}`}>{x.title}</span>
                      </div>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.p key="b" className="overflow-hidden pb-4 pl-[5.75rem] pr-4 text-[15px] text-white/65"
                            initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                            {x.body}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Stage: the printed code never changes; only where its link points does. */}
            <div className="order-1 lg:order-2">
              <div className="relative flex items-center justify-center gap-3 sm:gap-6">
                <motion.figure style={reduce ? undefined : { rotate: flyerRotate }} className="w-[42%] max-w-[230px] rounded-2xl bg-white p-3 text-ink shadow-[0_40px_80px_-24px_rgba(0,0,0,.7)] sm:p-4">
                  <p className="display text-[clamp(15px,2vw,24px)] leading-none">See today&apos;s menu</p>
                  <div className="mt-3 [&>svg]:block [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                  <figcaption className="mt-2 text-center text-[11px] font-medium text-muted">Printed once, 500 copies</figcaption>
                </motion.figure>

                <motion.div style={reduce ? undefined : { y: phoneY }} className="w-[46%] max-w-[240px]">
                  <div className="rounded-[2.3rem] bg-[#2f3036] p-[7px] shadow-[0_50px_90px_-30px_rgba(0,0,0,.85)] ring-1 ring-white/10">
                    <div className="relative aspect-[9/18] overflow-hidden rounded-[1.9rem] bg-white text-ink">
                      <div className="absolute left-1/2 top-2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-[#2f3036]" />
                      <AnimatePresence initial={false}>
                        <motion.div key={step} className="absolute inset-0 bg-white pt-8" initial={reduce ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                          <Screen step={step} />
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Link rail */}
              <div className="mx-auto mt-6 flex max-w-md flex-wrap items-center justify-center gap-2 text-[13px]">
                <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                  <svg viewBox="0 0 16 16" className="size-3.5 text-accent" aria-hidden><path fill="currentColor" d="M5 7V5a3 3 0 1 1 6 0v2h.5A1.5 1.5 0 0 1 13 8.5v5A1.5 1.5 0 0 1 11.5 15h-7A1.5 1.5 0 0 1 3 13.5v-5A1.5 1.5 0 0 1 4.5 7H5Zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2Z" /></svg>
                  {SHORT}
                </span>
                <span aria-hidden className="text-white/40">goes to</span>
                <span className="relative grid overflow-hidden rounded-full bg-accent px-3 py-1.5 font-semibold text-ink">
                  <AnimatePresence initial={false}>
                    <motion.span key={s.dest} className="[grid-area:1/1]" initial={reduce ? false : { y: "120%" }} animate={{ y: "0%" }} exit={{ y: "-120%" }} transition={{ duration: 0.45, ease: EASE }}>{s.dest}</motion.span>
                  </AnimatePresence>
                </span>
              </div>
              <p className="mt-2 text-center text-xs text-white/40">The printed link never changes. Only where it points does.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
