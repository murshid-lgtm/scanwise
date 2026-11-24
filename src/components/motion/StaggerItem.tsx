"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { item } from "./Reveal";

export function StaggerItem({ children, className, as = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" }) {
  const M = motion[as];
  return <M variants={item} className={className}>{children}</M>;
}
