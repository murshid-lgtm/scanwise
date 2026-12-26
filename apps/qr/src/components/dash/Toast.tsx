"use client";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@core/components/icons";

export type ToastMsg = { ok: boolean; t: string; id: number } | null;

/** A small confirmation that slides up from the bottom and goes away on its own. */
export function Toast({ msg }: { msg: ToastMsg }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <AnimatePresence>
        {msg && (
          <motion.div key={msg.id} role="status" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}
            className={`pointer-events-auto flex items-center gap-3 rounded-full py-3 pl-3 pr-5 text-sm font-medium shadow-pop ${msg.ok ? "bg-ink text-white" : "bg-danger text-white"}`}>
            <span className={`grid size-6 place-items-center rounded-full ${msg.ok ? "bg-accent text-ink" : "bg-white/20"}`}><Icon name={msg.ok ? "check" : "close"} className="size-3.5" /></span>
            {msg.t}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
