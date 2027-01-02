"use client";
import { useEffect, useMemo, useState } from "react";
import { takeDraft } from "./draft";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QR_TYPES, TYPES, defaultData, staticPayload, validate, type QrData, type QrType } from "@core/lib/qr/types";
import { DEFAULT_DESIGN, checkDesign, type Design } from "@core/lib/qr/render";
import { TypeForm } from "./TypeForm";
import { DesignPanel } from "./DesignPanel";
import { QrPreview } from "./QrPreview";
import { DownloadButtons } from "@core/components/DownloadButtons";
import { TypeIcon } from "@core/components/TypeIcon";

export type StudioCode = {
  id: string; name: string; type: QrType; dynamic: boolean; data: QrData; design: Design;
  shortUrl: string | null; readOnly: boolean; status: "active" | "paused";
};

type Props = {
  initialType?: QrType;
  existing?: StudioCode;
  shortBase: string; // e.g. https://app/r/
  dynamicLeft: number;
  planName: string;
  /** the owner's saved brand kit: new codes start from it */
  brandKit?: Partial<Design> | null;
};

export function Studio({ existing, shortBase, dynamicLeft, planName, initialType, brandKit }: Props) {
  const router = useRouter();
  const editing = !!existing;
  const [type, setType] = useState<QrType>(existing?.type ?? initialType ?? "url");
  const [dataByType, setDataByType] = useState<Record<string, QrData>>(existing ? { [existing.type]: existing.data } : {});
  const [name, setName] = useState(existing?.name ?? "");
  const [dynamicPref, setDynamic] = useState(existing?.dynamic ?? dynamicLeft > 0);
  const [design, setDesign] = useState<Design>({ ...DEFAULT_DESIGN, ...(existing ? existing.design : brandKit ?? {}) });
  const [kitSaved, setKitSaved] = useState(false);
  // arriving from the public generator after sign-in: bring back what they typed
  useEffect(() => {
    if (existing || !initialType || !new URLSearchParams(location.search).has("draft")) return;
    const d = takeDraft(initialType);
    if (d) setDataByType((m) => ({ ...m, [initialType]: { ...defaultData(initialType), ...d } }));
  }, [existing, initialType]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const data = dataByType[type] ?? defaultData(type);
  const canDynamic = TYPES[type].canBeDynamic;
  const pageOnly = !!TYPES[type].page;
  const dynamic = editing ? existing.dynamic : canDynamic && (dynamicPref || pageOnly);
  const contentErr = validate(type, data);
  const designCheck = checkDesign(design);
  const locked = !!existing?.readOnly;
  const touched = Object.values(data).some((v) => typeof v === "string" && v.trim());

  // Dynamic codes encode the short link; before saving we preview with a same-length placeholder.
  const previewText = useMemo(() => {
    if (dynamic) return existing?.shortUrl ?? `${shortBase}xxxxxxxxxx`;
    return contentErr ? null : staticPayload(type, data);
  }, [dynamic, existing, shortBase, contentErr, type, data]);
  const downloadable = editing ? !!previewText && designCheck.ok : !dynamic && !!previewText && designCheck.ok;

  async function save() {
    setError("");
    const n = name.trim() || (TYPES[type].label + " code");
    if (contentErr) return setError(contentErr);
    if (!designCheck.ok) return setError(designCheck.message!);
    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/codes/${existing.id}` : "/api/codes", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify((() => {
          // a chosen PDF travels beside the data, not in it
          const { file, ...rest } = data as QrData & { file?: string };
          const f = typeof file === "string" && file.startsWith("data:") ? { file: { name: String(rest.fileName ?? "document.pdf"), data: file } } : {};
          return editing ? { name: n, ...(existing.dynamic ? { data: rest } : {}), design, ...f } : { name: n, type, dynamic, data: rest, design, ...f };
        })()),
      });
      const j = await res.json();
      if (!res.ok) return setError(j.error ?? "Couldn't save.");
      if (editing) { setSaved(true); setTimeout(() => setSaved(false), 2500); router.refresh(); }
      else router.push(`/dashboard/codes/${j.id}?created=1`);
    } catch { setError("Network problem. Try again."); } finally { setSaving(false); }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {locked && (
          <div className="rounded-md border border-warning/40 bg-[#fff8e6] p-4 text-sm" role="status">
            <strong>Read-only on the {planName} plan.</strong> This code keeps working and counting scans, but you can&apos;t change it until you <Link href="/dashboard/billing" className="font-semibold text-accent-ink">upgrade</Link> or delete a newer editable code.
          </div>
        )}

        {!editing && (
          <section className="rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
            <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold"><span className="grid size-7 place-items-center rounded-full bg-ink text-sm text-white">1</span>What should it open?</h2>
            <div role="radiogroup" aria-label="QR type" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {QR_TYPES.map((t) => (
                <button key={t} type="button" role="radio" aria-checked={t === type} onClick={() => { setType(t); setError(""); }}
                  className={`flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3.5 text-xs font-semibold transition-colors ${t === type ? "border-ink bg-accent" : "border-border hover:border-border-input"}`}>
                  <TypeIcon type={t} className="size-6" />{TYPES[t].label}
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
          <h2 className="mb-5 flex items-center gap-3 text-lg font-semibold">{!editing && <span className="grid size-7 place-items-center rounded-full bg-ink text-sm text-white">2</span>}{editing ? "Content" : "Details"}</h2>
          <div className="mb-4">
            <label htmlFor="code-name" className="label">Name <span className="font-normal text-muted">(only you see this)</span></label>
            <input id="code-name" className="input" maxLength={80} placeholder={`e.g. Table menu – ${TYPES[type].label}`} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          {!editing && (
            <fieldset className="mb-5">
              <legend className="label">Kind of code</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm ${dynamic ? "border-ink bg-accent-soft shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-border"} ${!canDynamic || dynamicLeft <= 0 ? "cursor-not-allowed opacity-60" : ""}`}>
                  <input type="radio" name="kind" className="mt-0.5 accent-accent" checked={dynamic} disabled={!canDynamic || dynamicLeft <= 0} onChange={() => setDynamic(true)} />
                  <span><strong className="block">Editable</strong>
                    <span className="text-muted">{!canDynamic ? `${TYPES[type].label} codes can only be static.` : dynamicLeft > 0 ? `Change it after printing, see scans. ${dynamicLeft} left on ${planName}.` : <>None left on {planName}. <Link href="/dashboard/billing" className="font-semibold text-accent-ink">Upgrade</Link></>}</span></span>
                </label>
                <label className={`flex cursor-pointer gap-3 rounded-lg border p-4 text-sm ${!dynamic ? "border-ink bg-accent-soft shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-border"} ${pageOnly ? "cursor-not-allowed opacity-60" : ""}`}>
                  <input type="radio" name="kind" className="mt-0.5 accent-accent" checked={!dynamic} disabled={pageOnly} onChange={() => setDynamic(false)} />
                  <span><strong className="block">Static</strong><span className="text-muted">{pageOnly ? `${TYPES[type].label} codes open a page we host, so they're always editable.` : "Content lives in the image. Free and unlimited, can't be changed."}</span></span>
                </label>
              </div>
            </fieldset>
          )}
          {editing && !existing.dynamic ? (
            <p className="rounded-md bg-surface p-3 text-sm text-muted">This is a static code: its content is printed in the image and can&apos;t change. You can still restyle and re-download it.</p>
          ) : (
            <TypeForm type={type} data={data} onChange={(d) => setDataByType({ ...dataByType, [type]: d })} disabled={locked} idPrefix="studio" />
          )}
          {editing && existing.dynamic && (
            <p className="hint mt-3">Changes apply to the next scan. The printed image stays the same.</p>
          )}
        </section>

        <section className="rounded-xl bg-white p-5 ring-1 ring-border sm:p-6">
          <h2 className="mb-5 flex items-center gap-3 text-lg font-semibold">{!editing && <span className="grid size-7 place-items-center rounded-full bg-ink text-sm text-white">3</span>}Design</h2>
          <fieldset disabled={locked} className="disabled:opacity-60"><DesignPanel design={design} onChange={setDesign} /></fieldset>
        </section>
      </div>

      <aside className={`space-y-4 rounded-xl bg-white p-5 ring-1 ring-border lg:sticky lg:top-6 ${editing ? "order-first lg:order-none" : ""}`}>
        <QrPreview text={previewText} design={design} empty={touched ? contentErr ?? undefined : "Fill in the details to see your code"} />
        {!designCheck.ok && <p className="rounded-md bg-[#fdecee] p-3 text-sm text-danger" role="alert">{designCheck.message}</p>}
        {dynamic && (
          <div className="rounded-md bg-surface p-3 text-xs">
            <p className="font-semibold">Short link</p>
            {existing?.shortUrl ? (
              <div className="mt-1 flex items-center gap-2">
                <a href={existing.shortUrl} target="_blank" rel="noreferrer" className="truncate font-mono text-accent-ink">{existing.shortUrl.replace(/^https?:\/\//, "")}</a>
                <button type="button" className="ml-auto shrink-0 font-semibold text-accent-ink" onClick={() => navigator.clipboard.writeText(existing.shortUrl!)}>Copy</button>
              </div>
            ) : <p className="mt-1 text-muted">Created when you save. It never changes.</p>}
          </div>
        )}
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        {!locked && (
          <button type="button" className="btn-primary w-full" onClick={save} disabled={saving}>
            {saving ? "Saving…" : saved ? "Saved ✓" : editing ? "Save changes" : "Create QR code"}
          </button>
        )}
        {downloadable ? (
          <DownloadButtons text={previewText} design={design} name={name || TYPES[type].label} />
        ) : !editing && dynamic ? (
          <p className="text-center text-xs text-muted">Downloads unlock once the code is created.</p>
        ) : null}
        {!locked && designCheck.ok && (
          <button type="button" className="w-full text-center text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline" onClick={async () => {
            const r = await fetch("/api/account/brand-kit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(design) });
            if (r.ok) { setKitSaved(true); setTimeout(() => setKitSaved(false), 2500); }
          }}>{kitSaved ? "Saved as your brand kit ✓" : "Use this style for all new codes"}</button>
        )}
      </aside>
    </div>
  );
}
