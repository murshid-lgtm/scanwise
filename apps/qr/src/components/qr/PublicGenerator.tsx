"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { QR_TYPES, TYPES, defaultData, staticPayload, validate, type QrData, type QrType } from "@core/lib/qr/types";
import { DEFAULT_DESIGN } from "@core/lib/qr/render";
import { TypeForm } from "./TypeForm";
import { QrPreview } from "./QrPreview";
import { DownloadButtons } from "@core/components/DownloadButtons";

/** No-account generator: static codes, plain design. Used in the home hero and on each type page. */
export function PublicGenerator({ fixedType, layout = "split" }: { fixedType?: QrType; layout?: "split" | "stack" }) {
  const [type, setType] = useState<QrType>(fixedType ?? "url");
  const [all, setAll] = useState<Record<string, QrData>>({});
  const data = all[type] ?? defaultData(type);
  const err = validate(type, data);
  const touched = Object.values(data).some((v) => typeof v === "string" && v.trim());
  const text = useMemo(() => (err ? null : staticPayload(type, data)), [err, type, data]);

  return (
    <div className={`grid items-start gap-6 ${layout === "split" ? "md:grid-cols-[1fr_minmax(220px,260px)] md:gap-8" : ""}`}>
      <div className="min-w-0">
        {!fixedType && (
          <div role="tablist" aria-label="What the code opens" className="-mx-1 mb-5 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            {QR_TYPES.map((t) => (
              <button key={t} role="tab" type="button" aria-selected={t === type} onClick={() => setType(t)}
                className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${t === type ? "text-bg" : "text-muted hover:bg-surface hover:text-ink"}`}>
                {t === type && <motion.span layoutId={`pub-tab-${fixedType ?? "all"}`} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{TYPES[t].short}</span>
              </button>
            ))}
          </div>
        )}
        <TypeForm type={type} data={data} onChange={(d) => setAll({ ...all, [type]: d })} idPrefix="pub" />
        {touched && err && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}
        <div className="mt-5"><DownloadButtons text={text} design={DEFAULT_DESIGN} name={TYPES[type].label} /></div>
        <p className="mt-4 text-sm text-muted">
          Free and no sign-up. This one can&apos;t be changed after printing —{" "}
          <Link href="/login?next=/dashboard/new" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4 hover:decoration-ink">make an editable code</Link> if you might need to.
        </p>
      </div>
      <QrPreview text={text} design={DEFAULT_DESIGN} className={layout === "split" ? "order-first md:order-none" : "mx-auto w-full max-w-[200px]"} />
    </div>
  );
}
