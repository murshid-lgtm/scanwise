"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { QR_TYPES, TYPES, defaultData, staticPayload, validate, type QrData, type QrType } from "@/lib/qr/types";
import { DEFAULT_DESIGN } from "@/lib/qr/render";
import { TypeForm } from "./TypeForm";
import { QrPreview } from "./QrPreview";
import { DownloadButtons } from "./DownloadButtons";

/** No-account generator: static codes, plain design. Used in the home hero and on each type page. */
export function PublicGenerator({ fixedType }: { fixedType?: QrType }) {
  const [type, setType] = useState<QrType>(fixedType ?? "url");
  const [all, setAll] = useState<Record<string, QrData>>({});
  const data = all[type] ?? defaultData(type);
  const err = validate(type, data);
  const touched = Object.values(data).some((v) => typeof v === "string" && v.trim());
  const text = useMemo(() => (err ? null : staticPayload(type, data)), [err, type, data]);
  const caption = text ? `${TYPES[type].label.toUpperCase()} · STATIC · ${text.length} CHARS` : undefined;

  return (
    <div className="grid items-start gap-x-12 gap-y-8 md:grid-cols-[1fr_minmax(240px,300px)]">
      <div>
        {!fixedType && (
          <div role="tablist" aria-label="What the code opens" className="mb-6 flex flex-wrap gap-x-5 gap-y-1 border-b border-ink/15">
            {QR_TYPES.map((t) => (
              <button key={t} role="tab" type="button" aria-selected={t === type} onClick={() => setType(t)}
                className={`-mb-px border-b-2 pb-2 text-sm transition-colors ${t === type ? "border-accent font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                {TYPES[t].short}
              </button>
            ))}
          </div>
        )}
        <TypeForm type={type} data={data} onChange={(d) => setAll({ ...all, [type]: d })} idPrefix="pub" />
        {touched && err && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}
        <div className="mt-6"><DownloadButtons text={text} design={DEFAULT_DESIGN} name={TYPES[type].label} /></div>
        <p className="mt-5 max-w-[60ch] text-sm text-muted">
          Free, no sign-up. This code holds its content in the image, so it can&apos;t be changed after printing.{" "}
          <Link href="/login?next=/dashboard/new" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">Make an editable one instead</Link>
          {" "}to change it later, add your logo and count scans.
        </p>
      </div>
      <QrPreview text={text} design={DEFAULT_DESIGN} caption={caption} />
    </div>
  );
}
