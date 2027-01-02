"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { QR_TYPES, TYPES, defaultData, staticPayload, validate, bioLinks, type QrData, type QrType } from "@core/lib/qr/types";
import { saveDraft } from "./draft";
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
  const page = !!TYPES[type].page;
  const text = useMemo(() => (err || page ? null : staticPayload(type, data)), [err, page, type, data]);
  const next = `/dashboard/new?type=${type}&draft=1`;
  const go = () => { saveDraft(type, data); location.href = `/login?next=${encodeURIComponent(next)}`; };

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
        {page ? (
          <div className="mt-5">
            <button type="button" className="btn-primary w-full sm:w-auto" onClick={go}>Create this code free</button>
            <p className="mt-3 text-sm text-muted">{TYPES[type].label} codes open a page we host for you, so they need a free account. Sign in with Google or email and your details come with you. You can change the page any time, even after printing.</p>
          </div>
        ) : <>
        <div className="mt-5"><DownloadButtons text={text} design={DEFAULT_DESIGN} name={TYPES[type].label} /></div>
        <p className="mt-4 text-sm text-muted">
          Free and no sign-up. This one can&apos;t be changed after printing —{" "}
          <Link href="/login?next=/dashboard/new" className="font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4 hover:decoration-ink">make an editable code</Link> if you might need to.
        </p>
        </>}
      </div>
      {page ? <PagePreview type={type} data={data} className={layout === "split" ? "order-first md:order-none" : "mx-auto w-full max-w-[240px]"} />
        : <QrPreview text={text} design={DEFAULT_DESIGN} className={layout === "split" ? "order-first md:order-none" : "mx-auto w-full max-w-[200px]"} />}
    </div>
  );
}

const v = (x: unknown) => (typeof x === "string" ? x.trim() : "");
/** What people will see after scanning, drawn from the form as they type. */
function PagePreview({ type, data, className }: { type: QrType; data: QrData; className?: string }) {
  const btn = "block truncate rounded-full bg-white px-3 py-2 text-center text-[11px] font-semibold ring-1 ring-border";
  const lead = "block truncate rounded-full bg-accent px-3 py-2 text-center text-[11px] font-semibold";
  let body: React.ReactNode;
  if (type === "bio") {
    const links = bioLinks(data).filter((l) => l.label);
    body = <>
      <span className="mx-auto grid size-11 place-items-center rounded-2xl font-bold" style={{ background: v(data.color) || "#c8f031" }}>{(v(data.title) || "A").slice(0, 1).toUpperCase()}</span>
      <p className="mt-2 truncate text-center text-sm font-semibold">{v(data.title) || "Your name"}</p>
      <div className="mt-3 space-y-1.5">{(links.length ? links : [{ label: "Menu" }, { label: "Order online" }, { label: "Instagram" }]).slice(0, 5).map((l, i) => <span key={i} className={i === 0 ? lead : btn}>{l.label}</span>)}</div>
    </>;
  } else if (type === "card") {
    const name = v(data.name) || "Sara Al-Kuwari";
    body = <>
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent font-bold">{name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
      <p className="mt-2 truncate text-center text-sm font-semibold">{name}</p>
      <p className="truncate text-center text-[11px] text-muted">{[v(data.title), v(data.company)].filter(Boolean).join(" · ") || "Job title · Company"}</p>
      <div className="mt-3 grid grid-cols-2 gap-1.5">{["Call", "WhatsApp", "Email", "Website"].map((l) => <span key={l} className={btn}>{l}</span>)}</div>
      <span className={`${lead} mt-2`}>Save contact</span>
    </>;
  } else if (type === "pdf") {
    body = <>
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-xs font-bold">PDF</span>
      <p className="mt-2 truncate text-center text-sm font-semibold">{v(data.title) || "Winter menu"}</p>
      <p className="truncate text-center text-[11px] text-muted">{v(data.fileName) || "Your file"}</p>
      <span className={`${lead} mt-3`}>Open</span><span className={`${btn} mt-1.5`}>Download</span>
    </>;
  } else {
    body = <>
      <p className="truncate text-center text-[11px] text-muted">{v(data.business) || "Your business"}</p>
      <p className="mt-1 text-center text-sm font-semibold leading-tight">{v(data.question) || "How was your visit?"}</p>
      <p className="mt-3 text-center text-xl tracking-widest text-[#f5b400]">★★★★★</p>
      <p className="mt-2 text-center text-[11px] text-muted">4–5 stars go to Google. Lower ratings come to you privately.</p>
    </>;
  }
  return (
    <figure className={className} aria-label="Preview of the page people see">
      <div className="rounded-[28px] bg-ink p-2 shadow-card"><div className="min-h-[300px] rounded-[22px] bg-surface p-4">{body}</div></div>
      <figcaption className="mt-2 text-center text-xs text-muted">What people see when they scan</figcaption>
    </figure>
  );
}
