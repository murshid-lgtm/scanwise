"use client";
import { useState } from "react";

/** 4–5 stars go on to Google; 1–3 leave a private note for the owner instead. */
export function ReviewStars({ slug, business }: { slug: string; business: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [stage, setStage] = useState<"ask" | "note" | "thanks">("ask");
  const [comment, setComment] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(r: number, extra?: { comment?: string; contact?: string }) {
    setBusy(true);
    const res = await fetch(`/api/p/${slug}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ rating: r, ...extra }) }).then((x) => x.json()).catch(() => ({}));
    setBusy(false);
    if (res.google) location.href = res.google; else setStage("thanks");
  }
  if (stage === "thanks") return <p className="mt-6 rounded-2xl bg-accent-soft p-4 font-semibold text-accent-ink">Thank you. {business} will read this.</p>;
  if (stage === "note")
    return (
      <form className="mt-6 space-y-3 text-left" onSubmit={(e) => { e.preventDefault(); send(rating, { comment, contact }); }}>
        <p className="text-center text-muted">Sorry it wasn&apos;t great. What could {business} do better?</p>
        <textarea className="input min-h-28" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Tell them what happened" aria-label="What could be better" required />
        <input className="input" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="Phone or email, if you'd like a reply (optional)" aria-label="Contact (optional)" />
        <button className="btn-primary press h-14 w-full" disabled={busy || !comment.trim()}>{busy ? "Sending…" : "Send privately"}</button>
      </form>
    );
  return (
    <div className="mt-6">
      <div role="radiogroup" aria-label="Rating" className="flex justify-center gap-1.5" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)} disabled={busy}
            onClick={() => { setRating(n); if (n >= 4) send(n); else setStage("note"); }} className="press grid size-14 place-items-center">
            <svg viewBox="0 0 24 24" className="size-11" fill={(hover || rating) >= n ? "#f5b400" : "none"} stroke={(hover || rating) >= n ? "#f5b400" : "#c9cbc4"} strokeWidth="1.6" strokeLinejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">Tap a star</p>
    </div>
  );
}
