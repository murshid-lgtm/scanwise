"use client";
import { useState } from "react";

/** After the meal: 4–5 stars are invited to say so on Google; lower ratings go privately to the owner. */
export function RateVisit({ tid, k, name }: { tid: string; k: string; name: string }) {
  const [rating, setRating] = useState(0);
  const [stage, setStage] = useState<"ask" | "note" | "google" | "thanks">("ask");
  const [comment, setComment] = useState("");
  const [google, setGoogle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function send(r: number, c?: string) {
    setBusy(true);
    const j = await fetch("/api/m/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tid, k, rating: r, comment: c }) }).then((x) => x.json()).catch(() => ({}));
    setBusy(false);
    if (j.google) { setGoogle(j.google); setStage("google"); } else setStage("thanks");
  }
  return (
    <section className="rounded-2xl bg-surface p-4 text-center" aria-label="Rate your visit">
      {stage === "thanks" ? <p className="font-semibold">Thank you! · شكراً لك</p>
        : stage === "google" ? (
          <>
            <p className="font-semibold">So glad you enjoyed it!</p>
            <p className="mt-1 text-sm text-muted">Would you say so on Google? It helps {name} a lot.</p>
            <a href={google!} target="_blank" rel="noopener" className="btn-primary press mt-3 w-full">Write a Google review</a>
            <button type="button" className="mt-2 text-sm text-muted underline" onClick={() => setStage("thanks")}>Not now</button>
          </>
        ) : stage === "note" ? (
          <form onSubmit={(e) => { e.preventDefault(); send(rating, comment); }} className="space-y-2 text-left">
            <p className="text-center text-sm">Sorry it wasn&apos;t great. What went wrong? Only {name} will see this.</p>
            <textarea className="input min-h-24" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} aria-label="What went wrong" />
            <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send to the manager"}</button>
          </form>
        ) : (
          <>
            <p className="font-semibold">How was everything? · كيف كانت تجربتك؟</p>
            <div role="radiogroup" aria-label="Rating" className="mt-2 flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} disabled={busy}
                  onClick={() => { setRating(n); if (n >= 4) send(n); else setStage("note"); }} className="press grid size-12 place-items-center">
                  <svg viewBox="0 0 24 24" className="size-9" fill={rating >= n ? "#f5b400" : "none"} stroke={rating >= n ? "#f5b400" : "#b9bbb4"} strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>
                </button>
              ))}
            </div>
          </>
        )}
    </section>
  );
}
