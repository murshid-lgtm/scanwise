"use client";
import { useState, type ReactNode } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { EASE } from "./Reveal";

/** Sits flat at the top; once you scroll it becomes a floating bar, tucks away while you read down and returns when you scroll up. */
export function FloatingHeader({ children }: { children: ReactNode }) {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [floating, setFloating] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setFloating(y > 40);
    setHidden(y > 400 && y > prev + 4 ? true : y < prev - 4 ? false : hidden);
  });
  return (
    <motion.header className="fixed inset-x-0 top-0 z-50 px-3 pt-3" animate={{ y: hidden ? -100 : 0 }} transition={{ duration: 0.4, ease: EASE }}>
      <div className={`mx-auto max-w-6xl border transition-[background-color,border-color,box-shadow,border-radius] duration-500 ${floating ? "rounded-lg border-ink/10 bg-panel/85 shadow-[0_10px_30px_-12px_rgba(21,19,16,.25)] backdrop-blur-md" : "rounded-none border-transparent bg-transparent"}`}>
        {children}
      </div>
    </motion.header>
  );
}
