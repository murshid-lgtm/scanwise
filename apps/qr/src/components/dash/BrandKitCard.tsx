"use client";
import { useState } from "react";
import { CodeThumb } from "@core/components/CodeThumb";
import type { Design } from "@core/lib/qr/render";

export function BrandKitCard({ kit, canEdit }: { kit: Design | null; canEdit: boolean }) {
  const [gone, setGone] = useState(false);
  if (!kit || gone) return <p className="text-sm text-muted">No brand kit yet. New codes start in the standard black style.</p>;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="w-24 rounded-lg bg-white p-2 ring-1 ring-border"><CodeThumb text="https://example.com/brand-kit" design={kit} /></div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        <dt className="text-muted">Colour</dt><dd className="flex items-center gap-2"><span className="size-4 rounded-full ring-1 ring-border" style={{ background: kit.fg }} />{kit.fg}</dd>
        <dt className="text-muted">Background</dt><dd>{kit.transparent ? "Transparent" : kit.bg}</dd>
        <dt className="text-muted">Logo</dt><dd>{kit.logo ? "Yes" : "None"}</dd>
        <dt className="text-muted">Frame</dt><dd className="capitalize">{kit.frame === "none" ? "None" : kit.frameText || kit.frame}</dd>
      </dl>
      {canEdit && <button type="button" className="btn-ghost btn-sm ms-auto text-danger" onClick={async () => { if ((await fetch("/api/account/brand-kit", { method: "DELETE" })).ok) setGone(true); }}>Remove</button>}
    </div>
  );
}
