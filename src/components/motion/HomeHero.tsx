"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { FloatingPrints } from "./FloatingPrints";
import { SplitHeadline, EASE } from "./Reveal";
import { Magnetic } from "./Magnetic";

export function HomeHero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const textO = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  return (
    <section ref={ref} className="relative mx-auto max-w-6xl px-5 pb-12 pt-6 lg:min-h-[78vh] lg:pt-16">
      <motion.div style={reduce ? undefined : { y: textY, opacity: textO }} className="relative z-20 lg:max-w-[66%]">
        <SplitHeadline text="Print it once. Point it anywhere later." accent={["anywhere"]} className="display text-[clamp(44px,7vw,92px)]" />
        <motion.p className="mt-7 max-w-[46ch] text-lg text-muted" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.7 }}>
          QR codes for menus, flyers, packaging and business cards. Change where an editable code goes after it&apos;s printed, and see how often it&apos;s scanned.
        </motion.p>
        <motion.div className="mt-9 flex flex-wrap items-center gap-3" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.85 }}>
          <Magnetic><Link href="/login?next=/dashboard/new" className="btn-primary btn-lg">Create an editable code</Link></Magnetic>
          <a href="#make" className="btn-ghost btn-lg group">Try it without an account <span aria-hidden className="transition-transform group-hover:translate-y-0.5">↓</span></a>
        </motion.div>
      </motion.div>
      <div className="relative mt-10 h-[340px] overflow-hidden sm:h-[420px] lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-auto lg:w-[40%] lg:overflow-visible">
        <FloatingPrints target={ref} />
      </div>
    </section>
  );
}
