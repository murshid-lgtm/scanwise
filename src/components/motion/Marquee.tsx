"use client";
import { useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity, useReducedMotion, wrap } from "motion/react";

/** A band of words that drifts sideways and speeds up (and skews) with how fast you scroll. */
export function Marquee({ items, base = 3 }: { items: string[]; base?: number }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const { scrollY } = useScroll();
  const v = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(v, [-2000, 0, 2000], [-4, 0, 4], { clamp: false });
  const skew = useTransform(v, [-2500, 2500], [6, -6]);
  const dir = useRef(1);
  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const f = factor.get();
    if (f < 0) dir.current = -1; else if (f > 0) dir.current = 1;
    x.set(x.get() + dir.current * base * (delta / 1000) * (1 + Math.abs(f)));
  });
  const tx = useTransform(x, (val) => `${wrap(-50, 0, -val)}%`);
  const row = items.map((w, i) => (
    <span key={i} className="flex items-center">
      <span className="display px-6 text-[clamp(40px,8vw,112px)]">{w}</span>
      <svg viewBox="0 0 14 14" className="size-[clamp(18px,2.6vw,34px)] shrink-0" aria-hidden><path fillRule="evenodd" fill="currentColor" d="M0 0h14v14H0zM2 2v10h10V2z" /><rect x="4" y="4" width="6" height="6" fill="currentColor" /></svg>
    </span>
  ));
  return (
    <div className="overflow-hidden whitespace-nowrap py-6" aria-label={items.join(", ")}>
      <motion.div aria-hidden className="flex w-max" style={reduce ? undefined : { x: tx, skewX: skew }}>
        {row}{row}
      </motion.div>
    </div>
  );
}
