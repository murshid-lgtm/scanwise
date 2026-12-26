"use client";
import { useEffect, useState } from "react";

const STEPS = [["new", "Received"], ["preparing", "Preparing"], ["ready", "Ready"], ["served", "Done"]] as const;

export function OrderTracker({ tid, k, kind, canPay }: { tid: string; k: string; kind: string; canPay: boolean }) {
  const [s, setS] = useState<{ status: string; due: number } | null>(null);
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      const j = await fetch(`/api/o/status?tid=${tid}&k=${encodeURIComponent(k)}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (!stop && j?.status) setS(j);
    };
    tick();
    const id = setInterval(tick, 6000);
    return () => { stop = true; clearInterval(id); };
  }, [tid, k]);
  const at = s ? STEPS.findIndex(([id]) => id === s.status) : 0;
  if (s?.status === "cancelled") return <p className="mt-5 rounded-lg bg-[#fde8e8] p-4 font-semibold text-danger">This order was cancelled. Please call the restaurant.</p>;
  return (
    <div className="mt-6">
      <ol className="grid grid-cols-4 gap-2" aria-label="Order progress">
        {STEPS.map(([id, label], i) => (
          <li key={id} aria-current={i === at ? "step" : undefined}>
            <span className={`block h-2 rounded-full transition-colors ${i <= at ? "bg-ink" : "bg-ink/10"}`} />
            <span className={`mt-2 block text-xs ${i === at ? "font-semibold" : "text-muted"}`}>{id === "ready" && kind === "delivery" ? "On the way" : label}</span>
          </li>
        ))}
      </ol>
      {s?.status === "ready" && <p className="mt-4 rounded-lg bg-accent-soft p-3 font-semibold text-accent-ink">{kind === "delivery" ? "Your order is on its way." : "Your order is ready to collect."}</p>}
      {canPay && s && s.due > 0 && (
        <button type="button" disabled={paying} className="btn-primary mt-4 w-full" onClick={async () => {
          setPaying(true);
          const j = await fetch("/api/o/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tid, k }) }).then((r) => r.json()).catch(() => null);
          if (j?.url) location.href = j.url; else setPaying(false);
        }}>{paying ? "Opening…" : "Pay now by card"}</button>
      )}
    </div>
  );
}
