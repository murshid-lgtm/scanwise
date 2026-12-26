"use client";
import Link from "next/link";
import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TYPES, type QrType } from "@core/lib/qr/types";
import { renderSvg } from "@core/lib/qr/render";
import { TypeIcon } from "@core/components/TypeIcon";
import { EASE } from "./Reveal";
import { siteLink } from "@/lib/site";

function Tile({ type, i }: { type: QrType; i: number }) {
  const reduce = useReducedMotion();
  const t = TYPES[type];
  const svg = useMemo(() => renderSvg(siteLink(`/qr/${t.slug}`), { pattern: "soft", corner: "round" }, { size: 96 }).svg.replace(/width="[^"]+" height="[^"]+"/, 'width="100%" height="100%"'), [type]);
  return (
    <motion.li initial={reduce ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.6, ease: EASE, delay: (i % 3) * 0.06 }}>
      <Link href={`/qr/${t.slug}`} className="card-soft group relative flex h-full flex-col overflow-hidden rounded-lg border border-border p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-[0_24px_48px_-24px_rgba(24,24,27,.3)]">
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-accent/0 blur-2xl transition-colors duration-500 group-hover:bg-accent/50" />
        <div className="relative flex items-start justify-between">
          <span className="grid size-12 place-items-center rounded-md bg-surface transition-colors duration-300 group-hover:bg-accent"><TypeIcon type={type} className="size-6" /></span>
          <span aria-hidden className="w-14 translate-y-2 rotate-6 opacity-0 transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:translate-y-0 group-hover:rotate-0 group-hover:opacity-100 [&>svg]:block [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <h3 className="display-sm relative mt-6 text-2xl">{t.label}</h3>
        <p className="mt-1.5 text-muted">{t.blurb}</p>
        <p className="mt-auto pt-5"><span className={`chip ${t.canBeDynamic ? "bg-accent-soft text-accent-ink" : "bg-surface text-muted"}`}>{t.canBeDynamic ? "Static or editable" : "Static only"}</span></p>
      </Link>
    </motion.li>
  );
}

export function TypeGrid() {
  return <ul className="mt-12 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.keys(TYPES) as QrType[]).map((t, i) => <Tile key={t} type={t} i={i} />)}</ul>;
}
