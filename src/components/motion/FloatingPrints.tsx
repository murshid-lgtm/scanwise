"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, useScroll, useTransform, useMotionValue, useSpring, useReducedMotion, type MotionValue } from "motion/react";
import { renderSvg, type Design } from "@/lib/qr/render";
import { EASE } from "./Reveal";

function Qr({ text, d, className = "" }: { text: string; d: Partial<Design>; className?: string }) {
  const svg = useMemo(() => renderSvg(text, d, { size: 160 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [text, d]);
  return <div aria-hidden className={`[&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

type Piece = { key: string; x: string; y: string; w: string; rot: number; depth: number; float: number; body: ReactNode };

// Fictional businesses: these are examples of printed things, not customers.
const PIECES: Piece[] = [
  { key: "tent", x: "4%", y: "6%", w: "clamp(120px,15vw,200px)", rot: -6, depth: 1, float: 7,
    body: (
      <div className="bg-[#fbf9f4] p-3 pb-2 shadow-paper">
        <Qr text="https://scan.example/menu" d={{ pattern: "liquid", corner: "round", fg: "#151310", frame: "bottom", frameText: "SCAN FOR THE MENU", frameColor: "#b8320d" }} />
        <p className="mt-2 text-center font-mono text-[10px] tracking-widest text-muted">TABLE 12</p>
      </div>
    ) },
  { key: "poster", x: "58%", y: "0%", w: "clamp(110px,12vw,170px)", rot: 5, depth: 1.5, float: 9,
    body: (
      <div className="bg-ink p-3 text-bg shadow-paper">
        <p className="display text-[clamp(14px,1.6vw,22px)] leading-none">OPEN<br />HOUSE</p>
        <p className="mt-1 font-mono text-[9px] tracking-widest text-bg/60">SAT · 4 PM</p>
        <div className="mt-3 bg-white p-1.5"><Qr text="https://scan.example/open-house" d={{ pattern: "dots", corner: "circle", fg: "#151310" }} /></div>
      </div>
    ) },
  { key: "card", x: "14%", y: "60%", w: "clamp(170px,19vw,250px)", rot: 8, depth: 0.6, float: 8,
    body: (
      <div className="flex items-center gap-3 bg-white p-3 shadow-paper">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">Layla Haddad</p>
          <p className="truncate font-mono text-[9px] text-muted">CERAMICS STUDIO</p>
          <div className="mt-3 h-px bg-ink/15" />
          <p className="mt-1.5 font-mono text-[9px] text-muted">+966 50 000 0000</p>
        </div>
        <Qr text="https://scan.example/layla" d={{ pattern: "soft", corner: "soft", fg: "#151310", eyeColor: "#b8320d" }} className="w-[38%] shrink-0" />
      </div>
    ) },
  { key: "sticker", x: "70%", y: "52%", w: "clamp(96px,10vw,140px)", rot: -12, depth: 1.8, float: 6,
    body: (
      <div className="grid aspect-square place-items-center rounded-full bg-accent p-[16%] shadow-paper">
        <Qr text="https://scan.example/wifi" d={{ pattern: "square", corner: "circle", fg: "#151310", bg: "#ffffff" }} className="rounded-sm bg-white p-1" />
      </div>
    ) },
  { key: "tag", x: "44%", y: "74%", w: "clamp(90px,9vw,130px)", rot: 14, depth: 1.2, float: 10,
    body: (
      <div className="relative bg-[#d9c29a] px-3 pb-3 pt-6 shadow-paper [clip-path:polygon(18%_0,82%_0,100%_14%,100%_100%,0_100%,0_14%)]">
        <span aria-hidden className="absolute left-1/2 top-2 size-2.5 -translate-x-1/2 rounded-full bg-bg ring-1 ring-ink/30" />
        <Qr text="https://scan.example/care" d={{ pattern: "leaf", corner: "leaf", fg: "#2b1f12", bg: "#ffffff" }} className="bg-white p-1" />
        <p className="mt-1.5 text-center font-mono text-[8px] tracking-widest text-[#2b1f12]/70">CARE GUIDE</p>
      </div>
    ) },
];

function Floating({ p, i, scroll, mx, my, travel }: { p: Piece; i: number; scroll: MotionValue<number>; mx: MotionValue<number>; my: MotionValue<number>; travel: number }) {
  const reduce = useReducedMotion();
  const y = useTransform(scroll, [0, 1], [0, -travel * p.depth]);
  const r = useTransform(scroll, [0, 1], [p.rot, p.rot + (p.rot > 0 ? 10 : -10) * p.depth]);
  const ox = useTransform(mx, (v) => v * 22 * p.depth);
  const oy = useTransform(my, (v) => v * 16 * p.depth);
  return (
    <motion.div className="absolute" style={{ left: p.x, top: p.y, width: p.w, zIndex: Math.round(p.depth * 10) }}
      initial={reduce ? false : { opacity: 0, y: 60, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.1, ease: EASE, delay: 0.35 + i * 0.09 }}>
      <motion.div style={reduce ? { rotate: p.rot } : { y, rotate: r }}>
        <motion.div style={reduce ? undefined : { x: ox, y: oy }}>
          <div className={reduce ? "" : "animate-[bob_var(--d)_ease-in-out_infinite]"} style={{ ["--d" as string]: `${p.float}s`, animationDelay: `${-i * 1.3}s` }}>
            {p.body}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Printed things a code ends up on, floating at different depths: they drift with scroll and lean toward the cursor. */
export function FloatingPrints({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ target, offset: ["start start", "end start"] });
  const mx = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 60, damping: 20 });
  // Big drift on desktop; a gentle one on phones so pieces never ride up under the header.
  const [travel, setTravel] = useState(60);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const set = () => setTravel(mq.matches ? 220 : 60);
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [mx, my]);
  return (
    <div aria-hidden className="relative h-full w-full">
      {PIECES.map((p, i) => <Floating key={p.key} p={p} i={i} scroll={scrollYProgress} mx={mx} my={my} travel={travel} />)}
    </div>
  );
}
