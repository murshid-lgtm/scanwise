"use client";
import { useState } from "react";
import { renderSvg, PATTERNS, CORNERS, FRAMES, PATTERN_LABELS, CORNER_LABELS, FRAME_LABELS, type Design } from "@core/lib/qr/render";
import { logoToDataUrl } from "@core/components/download";
import { siteLink } from "@/lib/site";

const SAMPLE = siteLink("/");
const PRESETS: { name: string; d: Partial<Design> }[] = [
  { name: "Ink", d: { fg: "#151310", fg2: "", bg: "#ffffff" } },
  { name: "Vermilion", d: { fg: "#b8320d", fg2: "", bg: "#ffffff" } },
  { name: "Navy", d: { fg: "#123a6b", fg2: "", bg: "#ffffff" } },
  { name: "Forest", d: { fg: "#1d4a2e", fg2: "", bg: "#f6f8f2" } },
  { name: "Plum", d: { fg: "#5a1f63", fg2: "#b8320d", bg: "#ffffff" } },
  { name: "Sepia", d: { fg: "#4a3320", fg2: "", bg: "#fbf6ec" } },
];

function Swatch({ label, value, onChange, id, allowEmpty }: { label: string; value: string; onChange: (v: string) => void; id: string; allowEmpty?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} picker`} value={value || "#000000"} onChange={(e) => onChange(e.target.value)} className="h-10 w-11 shrink-0 cursor-pointer rounded-sm border border-border-input bg-bg p-1" />
        <input id={id} className="input font-mono uppercase" value={value} placeholder={allowEmpty ? "none" : "#000000"} maxLength={7}
          onChange={(e) => { const v = e.target.value.trim(); onChange(v && !v.startsWith("#") ? "#" + v : v); }} />
      </div>
    </div>
  );
}

function Tiles<T extends string>({ items, labels, value, onPick, preview, name }: { items: readonly T[]; labels: Record<T, string>; value: T; onPick: (v: T) => void; preview: (v: T) => string; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {items.map((it) => (
        <button key={it} type="button" role="radio" aria-checked={value === it} onClick={() => onPick(it)}
          className={`rounded-lg border p-1.5 text-center text-[11px] font-semibold transition ${value === it ? "border-ink bg-accent-soft shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-border hover:border-border-input"}`}>
          <span className="block aspect-square [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: preview(it) }} />
          <span className="mt-1 block">{labels[it]}</span>
        </button>
      ))}
    </div>
  );
}

export function DesignPanel({ design, onChange }: { design: Design; onChange: (d: Design) => void }) {
  const [tab, setTab] = useState<"style" | "colour" | "frame" | "logo">("style");
  const [logoErr, setLogoErr] = useState("");
  const set = (p: Partial<Design>) => onChange({ ...design, ...p });
  const mini = (p: Partial<Design>) => renderSvg(SAMPLE, { ...design, logo: undefined, frame: "none", ...p }, { size: 64 }).svg;
  const tabs = [["style", "Pattern"], ["colour", "Colours"], ["frame", "Frame"], ["logo", "Logo"]] as const;

  return (
    <div>
      <div role="tablist" aria-label="Design options" className="mb-5 flex gap-5 border-b border-ink/15">
        {tabs.map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 pb-2 text-sm ${tab === k ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>

      {tab === "style" && (
        <div className="space-y-5">
          <div><p className="label">Dots</p><Tiles name="Dot pattern" items={PATTERNS} labels={PATTERN_LABELS} value={design.pattern} onPick={(pattern) => set({ pattern })} preview={(pattern) => mini({ pattern, corner: "square" })} /></div>
          <div><p className="label">Corners</p><Tiles name="Corner style" items={CORNERS} labels={CORNER_LABELS} value={design.corner} onPick={(corner) => set({ corner })} preview={(corner) => mini({ corner, pattern: "square" })} /></div>
        </div>
      )}

      {tab === "colour" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.name} type="button" onClick={() => set(p.d)} className="flex items-center gap-1.5 rounded-sm border border-border bg-panel px-2 py-1 text-xs hover:border-ink">
                <span className="size-3.5 rounded-[2px]" style={{ background: p.d.fg2 ? `linear-gradient(135deg, ${p.d.fg}, ${p.d.fg2})` : p.d.fg }} />{p.name}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Swatch id="c-fg" label="Code colour" value={design.fg} onChange={(fg) => set({ fg })} />
            <Swatch id="c-bg" label="Background" value={design.bg} onChange={(bg) => set({ bg })} />
            <Swatch id="c-fg2" label="Gradient to" value={design.fg2 ?? ""} onChange={(fg2) => set({ fg2 })} allowEmpty />
            <Swatch id="c-eye" label="Corner colour" value={design.eyeColor ?? ""} onChange={(eyeColor) => set({ eyeColor })} allowEmpty />
          </div>
          {design.fg2 ? (
            <div><label htmlFor="c-ang" className="label">Gradient angle: {design.gradientAngle ?? 45}°</label>
              <input id="c-ang" type="range" min={0} max={360} step={15} value={design.gradientAngle ?? 45} onChange={(e) => set({ gradientAngle: +e.target.value })} className="w-full accent-accent" /></div>
          ) : null}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {design.fg2 ? <button type="button" className="font-semibold text-accent-ink" onClick={() => set({ fg2: "" })}>Remove gradient</button> : null}
            {design.eyeColor ? <button type="button" className="font-semibold text-accent-ink" onClick={() => set({ eyeColor: "" })}>Corners match code</button> : null}
            <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-accent" checked={!!design.transparent} onChange={(e) => set({ transparent: e.target.checked })} />Transparent background (PNG/SVG)</label>
          </div>
        </div>
      )}

      {tab === "frame" && (
        <div className="space-y-4">
          <div role="radiogroup" aria-label="Frame" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FRAMES.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={design.frame === f} onClick={() => set({ frame: f })}
                className={`rounded-lg border p-2 text-center text-xs font-semibold ${design.frame === f ? "border-ink bg-accent-soft shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-border hover:border-border-input"}`}>
                <span className="mx-auto block w-16 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderSvg(SAMPLE, { ...design, logo: undefined, frame: f, frameText: "SCAN" }, { size: 64 }).svg }} />
                <span className="mt-1 block">{FRAME_LABELS[f]}</span>
              </button>
            ))}
          </div>
          {design.frame !== "none" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="f-text" className="label">Label</label>
                <input id="f-text" className="input" maxLength={24} value={design.frameText ?? ""} onChange={(e) => set({ frameText: e.target.value })} />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["SCAN ME", "SEE THE MENU", "JOIN WI-FI", "SAVE CONTACT", "ORDER HERE", "FOLLOW US"].map((t) => (
                    <button key={t} type="button" className="chip border border-ink/25 text-muted hover:border-ink hover:text-ink" onClick={() => set({ frameText: t })}>{t}</button>
                  ))}
                </div>
              </div>
              <Swatch id="f-col" label="Frame colour" value={design.frameColor ?? ""} onChange={(frameColor) => set({ frameColor })} allowEmpty />
            </div>
          )}
        </div>
      )}

      {tab === "logo" && (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface">
              {design.logo ? <img src={design.logo} alt="Your logo" className="size-full object-contain" /> : <span className="text-xs text-muted">No logo</span>}
            </div>
            <div className="space-y-2">
              <label className="btn-secondary btn-sm cursor-pointer">
                {design.logo ? "Replace logo" : "Upload logo"}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only"
                  onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setLogoErr(""); try { set({ logo: await logoToDataUrl(f) }); } catch (er) { setLogoErr((er as Error).message); } }} />
              </label>
              {design.logo && <button type="button" className="btn-ghost btn-sm ml-2 text-danger" onClick={() => set({ logo: "" })}>Remove</button>}
              <p className="hint">PNG, JPG, WebP or SVG. A logo switches the code to its strongest error correction so it still scans.</p>
              {logoErr && <p className="text-sm text-danger" role="alert">{logoErr}</p>}
            </div>
          </div>
          {design.logo && (
            <div><label htmlFor="l-size" className="label">Logo size: {Math.round((design.logoSize ?? 0.2) * 100)}% of the code</label>
              <input id="l-size" type="range" min={0.12} max={0.24} step={0.02} value={design.logoSize ?? 0.2} onChange={(e) => set({ logoSize: +e.target.value })} className="w-full accent-accent" /></div>
          )}
        </div>
      )}
    </div>
  );
}
