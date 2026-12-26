"use client";
import { useState } from "react";

export function BookingForm({ slug, today, maxParty, from, to }: { slug: string; today: string; maxParty: number; from: string; to: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr(null);
    const res = await fetch("/api/o/book", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, partySize: party, name: f.get("name"), phone: f.get("phone"), date: f.get("date"), time: f.get("time"), note: f.get("note") || undefined }) }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : { error: "No connection. Try again." };
    if (!res?.ok) { setBusy(false); return setErr(j.error ?? "Something went wrong."); }
    location.href = j.url;
  }
  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <div>
        <p className="label">How many people?</p>
        <div className="flex flex-wrap gap-2">{Array.from({ length: Math.min(maxParty, 8) }, (_, i) => i + 1).map((n) => <button key={n} type="button" aria-pressed={party === n} onClick={() => setParty(n)} className={`size-11 rounded-full font-semibold ${party === n ? "bg-ink text-white" : "bg-surface"}`}>{n}</button>)}
          {maxParty > 8 && <input type="number" min={1} max={maxParty} aria-label="More people" value={party} onChange={(e) => setParty(Number(e.target.value))} className="input h-11 w-20" />}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="d">Date</label><input id="d" name="date" type="date" required min={today} defaultValue={today} className="input" /></div>
        <div><label className="label" htmlFor="t">Time <span className="font-normal text-muted">({from}–{to})</span></label><input id="t" name="time" type="time" required step={900} defaultValue="20:00" className="input" /></div>
        <div><label className="label" htmlFor="n">Name</label><input id="n" name="name" required autoComplete="name" className="input" /></div>
        <div><label className="label" htmlFor="p">Mobile</label><input id="p" name="phone" type="tel" required autoComplete="tel" dir="ltr" className="input" /></div>
      </div>
      <div><label className="label" htmlFor="note">Anything we should know? <span className="font-normal text-muted">(optional)</span></label><input id="note" name="note" maxLength={300} placeholder="Birthday, high chair, outside seating…" className="input" /></div>
      {err && <p role="alert" className="rounded-lg bg-[#fde8e8] p-3 text-sm text-danger">{err}</p>}
      <button disabled={busy} className="btn-primary h-13 w-full text-base">{busy ? "Sending…" : `Request a table for ${party}`}</button>
    </form>
  );
}
