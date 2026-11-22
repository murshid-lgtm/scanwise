"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { QR_TYPES, TYPES, defaultData, staticPayload, validate, type QrData, type QrType } from "@/lib/qr/types";
import { DEFAULT_DESIGN } from "@/lib/qr/render";
import { TypeForm } from "./TypeForm";
import { QrPreview } from "./QrPreview";
import { DownloadButtons } from "./DownloadButtons";
import { TypeIcon } from "@/components/icons";

/** No-account generator: static codes only, plain design. Used on the home page and on each type page. */
export function PublicGenerator({ fixedType, compact }: { fixedType?: QrType; compact?: boolean }) {
  const [type, setType] = useState<QrType>(fixedType ?? "url");
  const [all, setAll] = useState<Record<string, QrData>>({});
  const data = all[type] ?? defaultData(type);
  const err = validate(type, data);
  const touched = Object.values(data).some((v) => typeof v === "string" && v.trim());
  const text = useMemo(() => (err ? null : staticPayload(type, data)), [err, type, data]);

  return (
    <div className="card grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_300px]">
      <div>
        {!fixedType && (
          <div role="tablist" aria-label="QR type" className="mb-5 flex flex-wrap gap-1.5">
            {(compact ? (["url", "wifi", "whatsapp", "vcard", "text"] as QrType[]) : QR_TYPES).map((t) => (
              <button key={t} role="tab" type="button" aria-selected={t === type} onClick={() => setType(t)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold ${t === type ? "border-accent bg-accent text-on-accent" : "border-border hover:border-border-input"}`}>
                <TypeIcon type={t} className="size-4" />{TYPES[t].short}
              </button>
            ))}
            {compact && <Link href="/#types" className="px-2 py-1.5 text-sm font-bold text-accent">+4 more</Link>}
          </div>
        )}
        <TypeForm type={type} data={data} onChange={(d) => setAll({ ...all, [type]: d })} idPrefix="pub" />
        {touched && err && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}
        <div className="mt-5 rounded-md bg-surface p-4 text-sm">
          <p><strong>This is a static code:</strong> what you typed is stored inside the image, so it works forever but can&apos;t be changed after printing.</p>
          <p className="mt-1 text-muted">Want to edit it later, add your logo and colours, and see who scans? <Link href="/login?next=/dashboard/new" className="font-bold text-accent underline-offset-2 hover:underline">Make a free editable code</Link></p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <QrPreview text={text} design={DEFAULT_DESIGN} />
        <DownloadButtons text={text} design={DEFAULT_DESIGN} name={TYPES[type].label} />
      </div>
    </div>
  );
}
