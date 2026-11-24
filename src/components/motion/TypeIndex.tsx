"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useReducedMotion } from "motion/react";
import { TYPES, staticPayload, type QrType } from "@/lib/qr/types";
import { renderSvg } from "@/lib/qr/render";
import { EASE } from "./Reveal";

const SAMPLE: Record<QrType, Record<string, string>> = {
  url: { url: "https://example.com" }, text: { text: "Table 12 · ask for the daily special" }, wifi: { ssid: "Guest", password: "welcome123", security: "WPA" },
  whatsapp: { phone: "+966500000000", message: "Hi!" }, email: { to: "hello@example.com", subject: "Booking" }, phone: { phone: "+966110000000" },
  sms: { phone: "+966500000000", message: "STOP" }, maps: { query: "24.7114, 46.6744" }, vcard: { firstName: "Layla", lastName: "Haddad", org: "Studio" },
};

/** The list of code types. On desktop, a live code of the hovered type follows the cursor. */
export function TypeIndex() {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<QrType | null>(null);
  const mx = useSpring(useMotionValue(0), { stiffness: 300, damping: 30 });
  const my = useSpring(useMotionValue(0), { stiffness: 300, damping: 30 });
  const svg = useMemo(() => (hover ? renderSvg(staticPayload(hover, SAMPLE[hover]), { pattern: "liquid", corner: "round", fg: "#151310" }, { size: 150 }).svg : ""), [hover]);
  return (
    <div className="relative" onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set(e.clientX - r.left); my.set(e.clientY - r.top); }} onPointerLeave={() => setHover(null)}>
      <ol className="mt-8 border-t border-ink">
        {Object.values(TYPES).map((t, i) => (
          <motion.li key={t.type} className="border-b border-ink/15"
            initial={reduce ? false : { opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.6, ease: EASE, delay: i * 0.04 }}>
            <Link href={`/qr/${t.slug}`} onPointerEnter={(e) => e.pointerType === "mouse" && setHover(t.type)}
              className="group relative grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 py-5 sm:grid-cols-[2.5rem_14rem_1fr_auto]">
              <span aria-hidden className="absolute inset-0 origin-left scale-x-0 bg-panel transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-x-100" />
              <span className="spec relative col-start-1 row-start-1">{String(i + 1).padStart(2, "0")}</span>
              <span className="display-sm relative col-start-2 row-start-1 text-xl transition-transform duration-300 group-hover:translate-x-2 group-hover:text-accent">{t.label}</span>
              <span className="relative col-start-2 row-start-2 text-sm text-muted sm:col-start-3 sm:row-start-1">{t.blurb}{!t.canBeDynamic && " Static only."}</span>
              <span aria-hidden className="relative col-start-3 row-start-1 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-accent sm:col-start-4">→</span>
            </Link>
          </motion.li>
        ))}
      </ol>
      {!reduce && (
        <AnimatePresence>
          {hover && (
            <motion.div key="peek" aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 hidden w-32 bg-white p-2 shadow-pop lg:block"
              style={{ x: mx, y: my, translateX: "40px", translateY: "-50%" }}
              initial={{ opacity: 0, scale: 0.6, rotate: -8 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} exit={{ opacity: 0, scale: 0.6, rotate: 4 }} transition={{ duration: 0.3, ease: EASE }}>
              <div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
