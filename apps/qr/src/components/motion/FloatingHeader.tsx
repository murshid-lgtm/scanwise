"use client";
import { useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { EASE } from "./Reveal";

/** A floating glass bar: tucks away while you read down, comes back when you scroll up. */
export function FloatingHeader({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [lifted, setLifted] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setLifted(y > 24);
    if (y > 500 && y > prev + 6) setHidden(true);
    else if (y < prev - 6 || y < 500) setHidden(false);
  });
  return (
    <motion.header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:pt-4" initial={{ y: -80 }} animate={{ y: hidden ? -100 : 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <div className={`mx-auto max-w-5xl rounded-full border bg-white/90 backdrop-blur-xl transition-[box-shadow,border-color] duration-500 ${lifted ? "border-ink/10 shadow-[0_12px_32px_-14px_rgba(24,24,27,.28)]" : "border-ink/[.06] shadow-none"}`}>
        {children}
      </div>
    </motion.header>
  );
}
