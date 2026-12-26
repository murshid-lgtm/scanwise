"use client";
import { TYPES, type QrData, type QrType } from "@core/lib/qr/types";

export function TypeForm({ type, data, onChange, disabled, idPrefix = "f" }: { type: QrType; data: QrData; onChange: (d: QrData) => void; disabled?: boolean; idPrefix?: string }) {
  const set = (k: string, v: string | boolean) => onChange({ ...data, [k]: v });
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      {TYPES[type].fields.map((f) => {
        const id = `${idPrefix}-${type}-${f.key}`;
        const span = f.half ? "col-span-2 sm:col-span-1" : "col-span-2";
        if (f.kind === "checkbox")
          return (
            <label key={f.key} className={`${span} flex items-center gap-2 text-sm`}>
              <input id={id} type="checkbox" className="size-4 accent-accent" checked={!!data[f.key]} disabled={disabled} onChange={(e) => set(f.key, e.target.checked)} />
              {f.label}
            </label>
          );
        return (
          <div key={f.key} className={span}>
            <label htmlFor={id} className="label">{f.label}{f.optional && f.kind !== "select" ? <span className="font-normal text-muted"> (optional)</span> : null}</label>
            {f.kind === "textarea" ? (
              <textarea id={id} className="input" rows={3} placeholder={f.placeholder} value={String(data[f.key] ?? "")} disabled={disabled} onChange={(e) => set(f.key, e.target.value)} maxLength={1500} />
            ) : f.kind === "select" ? (
              <select id={id} className="input" value={String(data[f.key] ?? f.options?.[0]?.value)} disabled={disabled} onChange={(e) => set(f.key, e.target.value)}>
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (
              <input id={id} className="input" type={f.kind === "password" ? "text" : f.kind === "url" ? "text" : f.kind ?? "text"} inputMode={f.kind === "url" ? "url" : f.kind === "tel" ? "tel" : undefined}
                autoComplete="off" spellCheck={false} placeholder={f.placeholder} value={String(data[f.key] ?? "")} disabled={disabled} onChange={(e) => set(f.key, e.target.value)} maxLength={500} />
            )}
            {f.hint && <p className="hint">{f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}
