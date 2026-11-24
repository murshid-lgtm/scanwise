"use client";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, useReducedMotion } from "motion/react";
import { renderSvg } from "@/lib/qr/render";
import { EASE } from "./Reveal";

// A fictional café, used to show one printed code pointing at four different things over a season.
const STEPS = [
  { when: "Week 1", title: "The flyer goes up.", body: "500 copies, taped to every table. The code points at the autumn menu.", url: "najd-cafe.example/autumn" },
  { when: "Week 9", title: "The menu changes.", body: "Paste the new link and save. The next person who scans sees winter dishes. Nothing is reprinted.", url: "najd-cafe.example/winter" },
  { when: "1 January", title: "You close for the holiday.", body: "Point the same code at a notice with your reopening date, then switch it back on the 4th.", url: "najd-cafe.example/holiday" },
  { when: "Spring", title: "The campaign ends.", body: "Pause the code. Anyone who finds an old flyer gets a polite “switched off” page, not an error.", url: "paused" },
];

function Screen({ step }: { step: number }) {
  if (step === 0 || step === 1) {
    const items = step === 0 ? [["Pumpkin latte", "18"], ["Fig toast", "24"], ["Cardamom bun", "12"], ["Date cold brew", "21"]] : [["Saffron hot chocolate", "22"], ["Lentil soup", "26"], ["Kunafa slice", "19"], ["Ginger tea", "14"]];
    return (
      <div className="p-4">
        <p className="text-[10px] font-semibold text-muted">Najd Café</p>
        <p className="display mt-1 text-[22px]">{step === 0 ? "Autumn" : "Winter"}<br />menu</p>
        <ul className="mt-4 divide-y divide-ink/10 text-[12px]">
          {items.map(([n, p]) => <li key={n} className="flex justify-between py-2"><span>{n}</span><span className="text-muted">{p}</span></li>)}
        </ul>
        <div className={`mt-4 h-16 rounded-xl ${step === 0 ? "bg-[#e9a24d]" : "bg-[#5b7fa6]"}`} />
      </div>
    );
  }
  if (step === 2)
    return (
      <div className="grid h-full place-items-center p-5 text-center">
        <div>
          <p className="display text-[40px] leading-none text-accent-ink">1–3</p>
          <p className="display-sm mt-2 text-lg">January</p>
          <p className="mt-3 text-[12px] text-muted">We&apos;re closed for the holiday. Back on the 4th with the coffee on.</p>
        </div>
      </div>
    );
  return (
    <div className="grid h-full place-items-center p-5 text-center">
      <div>
        <div className="mx-auto size-8 rounded-full border-2 border-ink/25" />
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
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const flyerRotate = useTransform(scrollYProgress, [0, 1], [-4, 3]);
  const phoneY = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const qr = useMemo(() => renderSvg("https://sw.example/r/x7Kq2Lm9Pd", { pattern: "liquid", corner: "round", fg: "#151310" }, { size: 200 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), []);
  const s = STEPS[step];

  return (
    <section ref={ref} id="how" aria-label="How an editable code works, over one season" className="relative px-3 sm:px-4" style={{ height: `${STEPS.length * 90 + 60}vh` }}>
      <div className="sticky top-0 flex h-dvh flex-col py-3 sm:py-4">
      <div className="relative mx-auto flex w-full max-w-[1400px] flex-1 flex-col overflow-hidden rounded-stage bg-ink text-white">
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_1.15fr] lg:gap-12">
          <div className="order-2 lg:order-1">
            <h2 className="text-lg font-semibold text-white/60">One printed code. Four jobs this year.</h2>
            <div className="mt-4 grid min-h-[11.5rem] sm:min-h-[10rem]">
              <AnimatePresence initial={false}>
                <motion.div key={step} className="[grid-area:1/1]" initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.45, ease: EASE }}>
                  <p className="inline-flex rounded-full bg-accent px-3 py-1 text-sm font-semibold text-ink">{s.when}</p>
                  <p className="display mt-4 text-4xl sm:text-6xl">{s.title}</p>
                  <p className="mt-4 max-w-[42ch] text-lg text-white/70">{s.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <ol className="mt-8 flex gap-2" aria-label="Progress">
              {STEPS.map((x, i) => (
                <li key={x.when} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                  <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: i < step ? "100%" : i === step ? "100%" : "0%", opacity: i <= step ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }} />
                  <span className="sr-only">{x.when}{i === step ? " (current)" : ""}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="order-1 flex items-center justify-center gap-4 sm:gap-8 lg:order-2">
            <motion.figure style={reduce ? undefined : { rotate: flyerRotate }} className="w-[40%] max-w-[230px] rounded-2xl bg-white p-3 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] sm:p-4">
              <p className="display text-[clamp(14px,2.2vw,24px)] leading-none">See today&apos;s menu</p>
              <div className="mt-3 [&>svg]:block [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
              <figcaption className="mt-2 text-center text-[11px] font-medium text-muted">Printed once, 500 copies</figcaption>
            </motion.figure>

            <div className="hidden flex-col items-center gap-2 sm:flex" aria-hidden>
              <div className="relative h-px w-16 bg-white/25">
                <motion.span key={step} className="absolute -top-[3px] size-[7px] rounded-full bg-accent" initial={{ left: "0%" }} animate={{ left: "100%" }} transition={{ duration: 0.7, ease: EASE }} />
              </div>
              <span className="text-[11px] text-white/45">scan</span>
            </div>

            <motion.div style={reduce ? undefined : { y: phoneY }} className="w-[46%] max-w-[250px]">
              <div className="rounded-[2.2rem] border-[7px] border-[#2f2f35] bg-[#2f2f35] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]">
                <div className="relative aspect-[9/17] overflow-hidden rounded-[1.7rem] bg-white text-ink">
                  <div className="flex items-center gap-1 border-b border-ink/10 px-3 py-2 text-[9px] text-muted">
                    <span className="size-1.5 rounded-full bg-success" />
                    <motion.span key={s.url} className="truncate" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>{s.url === "paused" ? "sw.example/r/x7Kq2Lm9Pd" : s.url}</motion.span>
                  </div>
                  <AnimatePresence initial={false}>
                    <motion.div key={step} className="absolute inset-x-0 bottom-0 top-7 bg-white" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.5, ease: EASE }}>
                      <Screen step={step} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
        <div className="h-1 w-full bg-white/10"><motion.div className="h-full bg-accent" style={{ width: bar }} /></div>
      </div>
      </div>
    </section>
  );
}
