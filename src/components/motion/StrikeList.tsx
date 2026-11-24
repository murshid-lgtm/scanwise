"use client";
import { motion, useReducedMotion } from "motion/react";
import { EASE } from "./Reveal";

/** Items that get struck through as they scroll into view: the things we don't collect. */
export function StrikeList({ items }: { items: string[] }) {
  const reduce = useReducedMotion();
  return (
    <ul className="mt-2 divide-y divide-ink/15 text-[15px] text-muted">
      {items.map((x, i) => (
        <li key={x} className="py-2.5">
          <span className="relative">
            {x}
            <motion.span aria-hidden className="absolute left-0 top-1/2 h-[1.5px] w-full origin-left bg-accent"
              initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: "0px 0px -15% 0px" }}
              transition={{ duration: 0.6, ease: EASE, delay: 0.3 + i * 0.15 }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
