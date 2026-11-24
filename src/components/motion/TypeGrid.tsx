"use client";
import Link from "next/link";
import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TYPES, staticPayload, type QrType } from "@/lib/qr/types";
import { renderSvg } from "@/lib/qr/render";
import { TypeIcon } from "@/components/icons";
import { EASE } from "./Reveal";

const SAMPLE: Record<QrType, Record<string, string>> = {
  url: { url: "https://example.com" }, text: { text: "Ask for the daily special" }, wifi: { ssid: "Guest", password: "welcome123", security: "WPA" },
  whatsapp: { phone: "+966500000000", message: "Hi!" }, email: { to: "hello@example.com" }, phone: { phone: "+966110000000" },
  sms: { phone: "+966500000000", message: "Hi" }, maps: { query: "24.7114, 46.6744" }, vcard: { firstName: "Layla", org: "Studio" },
};

function Tile({ type, i }: { type: QrType; i: number }) {
  const reduce = useReducedMotion();
  const t = TYPES[type];
  const svg = useMemo(() => renderSvg(staticPayload(type, SAMPLE[type]), { pattern: "soft", corner: "round" }, { size: 96 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [type]);
  return (
    <motion.li initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.6, ease: EASE, delay: (i % 3) * 0.06 }}>
      <Link href={`/qr/${t.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-card">
        <div className="flex items-start justify-between">
          <span className="grid size-12 place-items-center rounded-md bg-surface transition-colors duration-300 group-hover:bg-accent"><TypeIcon type={type} className="size-6" /></span>
          <span aria-hidden className="w-14 translate-y-2 rotate-6 opacity-0 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0 group-hover:rotate-0 group-hover:opacity-100 [&>svg]:block [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <h3 className="display-sm mt-6 text-2xl">{t.label}</h3>
        <p className="mt-1.5 text-muted">{t.blurb}</p>
        <p className="mt-auto pt-5 text-sm font-semibold">{t.canBeDynamic ? "Static or editable" : "Static only"}</p>
      </Link>
    </motion.li>
  );
}

export function TypeGrid() {
  return <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.keys(TYPES) as QrType[]).map((t, i) => <Tile key={t} type={t} i={i} />)}</ul>;
}
