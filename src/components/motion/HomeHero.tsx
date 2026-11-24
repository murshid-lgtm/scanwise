"use client";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { PublicGenerator } from "@/components/qr/PublicGenerator";
import { renderSvg, type Design } from "@/lib/qr/render";
import { EASE } from "./Reveal";
import { Magnetic } from "./Magnetic";
import { QrField } from "@/components/site/QrField";
import { siteLink } from "@/lib/site";

function MiniQr({ text, d }: { text: string; d: Partial<Design> }) {
  const svg = useMemo(() => renderSvg(text, d, { size: 120 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [text, d]);
  return <div aria-hidden className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** A small printed thing tucked behind the generator; it bobs and leans with the cursor. */
function Prop({ mx, my, depth, className, children, delay }: { mx: MotionValue<number>; my: MotionValue<number>; depth: number; className: string; children: React.ReactNode; delay: number }) {
  const reduce = useReducedMotion();
  const x = useTransform(mx, (v) => v * 26 * depth);
  const y = useTransform(my, (v) => v * 20 * depth);
  return (
    <motion.div aria-hidden className={`absolute hidden lg:block ${className}`} style={reduce ? undefined : { x, y }}
      initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 160, damping: 16, delay }}>
      <div className={reduce ? "" : "animate-[bob_7s_ease-in-out_infinite]"} style={{ animationDelay: `${-delay * 3}s` }}>{children}</div>
    </motion.div>
  );
}

export function HomeHero() {
  const reduce = useReducedMotion();
  const mx = useSpring(useMotionValue(0), { stiffness: 70, damping: 18 });
  const my = useSpring(useMotionValue(0), { stiffness: 70, damping: 18 });
  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); } };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [mx, my]);

  const lines = ["QR codes you can", "change after you", "print them."];
  return (
    <section className="px-3 pt-20 sm:px-4 sm:pt-24">
      <motion.div className="lime-sheen relative mx-auto max-w-[1400px] overflow-hidden rounded-stage pb-12 pt-12 sm:pt-16 lg:pb-16"
        initial={reduce ? false : { opacity: 0, scale: 0.97, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }}>
        {/* soft texture so the lime isn't a flat sheet */}
        <QrField cols={70} rows={32} seed={11} className="fade-edges absolute inset-0 h-full w-full text-ink/[.07]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[560px] rounded-full bg-white/35 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 size-[460px] rounded-full bg-[#9fcc00]/40 blur-3xl" />

        <div className="wrap relative grid items-center gap-10 lg:grid-cols-[1fr_minmax(360px,410px)] lg:gap-12">
          <div>
            <h1 className="display text-[clamp(46px,6.2vw,84px)]" aria-label={lines.join(" ")}>
              {lines.map((l, i) => (
                <span key={l} aria-hidden className="block overflow-hidden pb-[0.06em]">
                  <motion.span className="block" initial={reduce ? false : { y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 0.9, ease: EASE, delay: 0.25 + i * 0.1 }}>{l}</motion.span>
                </span>
              ))}
            </h1>
            <motion.p className="mt-6 max-w-[44ch] text-lg text-ink/75" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.6 }}>
              Put one on a menu, flyer or box. When the link changes, update it here and every printed copy follows. See how often each one is scanned.
            </motion.p>
            <motion.div className="mt-8 flex flex-wrap items-center gap-3" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE, delay: 0.72 }}>
              <Magnetic><Link href="/login?next=/dashboard/new" className="btn-dark btn-lg">Make an editable code</Link></Magnetic>
              <span className="text-sm text-ink/70">Free for your first 3. No card needed.</span>
            </motion.div>
          </div>

          <div className="relative">
            <Prop mx={mx} my={my} depth={1.4} delay={0.9} className="-left-16 top-6 w-24 -rotate-12">
              <div className="rounded-2xl bg-white p-2.5 shadow-pop"><MiniQr text={siteLink("/qr/website")} d={{ pattern: "liquid", corner: "round" }} /><p className="mt-1.5 text-center text-[10px] font-semibold">Table 12</p></div>
            </Prop>
            <Prop mx={mx} my={my} depth={1.8} delay={1.05} className="-right-5 -top-6 w-20 rotate-12">
              <div className="grid aspect-square place-items-center rounded-full bg-ink p-4 shadow-pop"><div className="rounded-md bg-white p-1"><MiniQr text={siteLink("/qr/wifi")} d={{ pattern: "dots", corner: "circle" }} /></div></div>
            </Prop>
            <Prop mx={mx} my={my} depth={1.1} delay={1.2} className="-bottom-8 -left-10 w-44 rotate-6">
              <div className="flex items-center gap-2 rounded-xl bg-white p-2.5 shadow-pop"><div className="w-12"><MiniQr text={siteLink("/qr/vcard")} d={{ pattern: "soft", corner: "soft" }} /></div><div className="min-w-0"><p className="truncate text-[11px] font-semibold">Layla Haddad</p><p className="truncate text-[10px] text-muted">Ceramics studio</p></div></div>
            </Prop>
            <motion.div id="make" className="relative scroll-mt-28 rounded-xl bg-white p-5 shadow-[0_40px_80px_-30px_rgba(24,24,27,.45)] sm:p-6"
              initial={reduce ? false : { opacity: 0, y: 60, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.45 }}>
              <PublicGenerator layout="stack" />
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
