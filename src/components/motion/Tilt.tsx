"use client";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";

/** A sheet of paper you can tip with the cursor; the shadow moves with it. */
export function Tilt({ children, className, max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 20 }), sy = useSpring(py, { stiffness: 180, damping: 20 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const shadowX = useTransform(sx, [0, 1], [14, -14]);
  const shadowY = useTransform(sy, [0, 1], [6, 26]);
  const boxShadow = useTransform([shadowX, shadowY], ([a, b]) => `${a}px ${b}px 30px -14px rgba(21,19,16,.45)`);
  return (
    <div style={{ perspective: 900 }} className={className}>
      <motion.div ref={ref} style={reduce ? undefined : { rotateX, rotateY, boxShadow }} className="h-full will-change-transform"
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => { px.set(0.5); py.set(0.5); }}>
        {children}
      </motion.div>
    </div>
  );
}
