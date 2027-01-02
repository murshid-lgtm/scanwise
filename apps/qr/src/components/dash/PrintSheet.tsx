"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { renderSvg, type Design } from "@core/lib/qr/render";

const TEMPLATES = {
  tent: { label: "Table tent", note: "A4, two A5 panels. Fold along the middle and stand it on a table." },
  flyer: { label: "Flyer", note: "One A4 page with a big code and your headline." },
  stickers: { label: "Stickers", note: "12 round 6 cm stickers on A4 (fits most round label sheets)." },
  cards: { label: "Cards", note: "10 cards at 85 × 55 mm on A4. Cut along the light lines." },
} as const;
type T = keyof typeof TEMPLATES;

function Qr({ svg, className = "" }: { svg: string; className?: string }) {
  return <div className={`[&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function PrintSheet({ id, text, design, name, headline: h0, sub: s0 }: { id: string; text: string; design: Design; name: string; headline: string; sub: string }) {
  const [t, setT] = useState<T>("tent");
  const [headline, setHeadline] = useState(h0);
  const [sub, setSub] = useState(s0);
  const [color, setColor] = useState(design.fg || "#18181b");
  const svg = useMemo(() => renderSvg(text, { ...design, frame: "none" }, { size: 600 }).svg.replace(/width="[^"]+" height="[^"]+"/, ""), [text, design]);

  const Panel = ({ flip }: { flip?: boolean }) => (
    <div className={`flex h-full flex-col items-center justify-center gap-[6mm] p-[12mm] text-center ${flip ? "rotate-180" : ""}`}>
      <p className="display text-[30pt] leading-[1.05]" style={{ color }}>{headline}</p>
      <Qr svg={svg} className="size-[70mm]" />
      <p className="text-[13pt] text-[#444]">{sub}</p>
    </div>
  );

  return (
    <div className="min-h-svh bg-surface print:bg-white">
      <style>{`@page { size: A4; margin: 0 } @media print { .sheet { box-shadow: none !important; margin: 0 !important } }`}</style>
      <header className="safe-top sticky top-0 z-10 border-b border-border bg-white/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href={`/dashboard/codes/${id}`} className="text-sm font-medium text-muted">← {name}</Link>
          <div role="tablist" aria-label="Template" className="flex flex-wrap rounded-full bg-surface p-1 text-sm">
            {(Object.keys(TEMPLATES) as T[]).map((k) => (
              <button key={k} role="tab" aria-selected={t === k} onClick={() => setT(k)} className={`press rounded-full px-3.5 py-1.5 font-medium ${t === k ? "bg-ink text-white" : "text-muted"}`}>{TEMPLATES[k].label}</button>
            ))}
          </div>
          <button className="btn-primary btn-sm ml-auto" onClick={() => print()}>Print or save PDF</button>
        </div>
        <div className="mx-auto flex max-w-5xl flex-wrap items-end gap-3 px-4 pb-3 text-sm">
          <label className="min-w-48 flex-1">Headline<input className="input mt-1" value={headline} maxLength={40} onChange={(e) => setHeadline(e.target.value)} /></label>
          <label className="min-w-48 flex-1">Line under the code<input className="input mt-1" value={sub} maxLength={60} onChange={(e) => setSub(e.target.value)} /></label>
          <label>Colour<input type="color" className="mt-1 block h-11 w-14 rounded-lg" value={color} onChange={(e) => setColor(e.target.value)} /></label>
          <p className="basis-full text-muted">{TEMPLATES[t].note}</p>
        </div>
      </header>

      <div className="overflow-x-auto py-6 print:p-0">
        <div className="sheet mx-auto h-[297mm] w-[210mm] bg-white shadow-card print:shadow-none">
          {t === "tent" && (
            <div className="grid h-full grid-rows-2">
              <div className="border-b border-dashed border-[#ccc]"><Panel flip /></div>
              <Panel />
            </div>
          )}
          {t === "flyer" && (
            <div className="flex h-full flex-col items-center justify-center gap-[10mm] p-[20mm] text-center">
              <p className="display text-[48pt] leading-[1.02]" style={{ color }}>{headline}</p>
              <Qr svg={svg} className="size-[120mm]" />
              <p className="text-[18pt] text-[#444]">{sub}</p>
            </div>
          )}
          {t === "stickers" && (
            <div className="grid grid-cols-3 content-center justify-items-center gap-y-[6mm] px-[9mm] py-[19mm]">
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="grid size-[60mm] place-items-center rounded-full ring-1 ring-[#e5e5e5]">
                  <div className="flex flex-col items-center gap-[1.5mm]">
                    <Qr svg={svg} className="size-[36mm]" />
                    <p className="max-w-[44mm] truncate text-[9pt] font-semibold" style={{ color }}>{headline}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {t === "cards" && (
            <div className="grid grid-cols-2 justify-center gap-0 px-[20mm] py-[11mm]" style={{ gridTemplateColumns: "85mm 85mm", gridAutoRows: "55mm" }}>
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="flex items-center gap-[4mm] p-[5mm] outline outline-[0.2mm] outline-[#ddd]">
                  <Qr svg={svg} className="size-[40mm] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[13pt] font-semibold leading-tight" style={{ color }}>{headline}</p>
                    <p className="mt-[2mm] text-[8pt] leading-snug text-[#555]">{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
