"use client";
import { useState } from "react";

export function PinLogin({ rid, name, team }: { rid: string; name: string; team: { id: string; name: string; role: string }[] }) {
  const [who, setWho] = useState<string | null>(team.length === 1 ? team[0].id : null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function go(p = pin) {
    if (!who || p.length < 4) return;
    setBusy(true); setErr(null);
    const res = await fetch(`/api/venue/${rid}/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ staffId: who, pin: p }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(j.error ?? "Couldn't sign in."); setPin(""); return; }
    location.href = j.role === "kitchen" ? `/venue/${rid}/kitchen` : `/venue/${rid}`;
  }
  const press = (d: string) => { if (busy) return; const p = (pin + d).slice(0, 6); setPin(p); };
  const person = team.find((t) => t.id === who);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <p className="text-sm text-muted">{name}</p>
      <h1 className="display text-4xl">{person ? `Hi ${person.name.split(" ")[0]}` : "Who's signing in?"}</h1>
      {team.length === 0 && <p className="mt-6 rounded-lg bg-white p-4 text-sm text-muted ring-1 ring-border">No staff yet. The owner adds the team and their PINs under Restaurants → Staff, or signs in to the dashboard to use these screens.</p>}
      {!person ? (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {team.map((t) => <button key={t.id} type="button" onClick={() => setWho(t.id)} className="rounded-xl bg-white p-4 text-start ring-1 ring-border hover:ring-ink"><p className="font-semibold">{t.name}</p><p className="text-sm capitalize text-muted">{t.role}</p></button>)}
          <a href={`/login?next=/venue/${rid}`} className="col-span-2 mt-2 text-center text-sm text-muted underline">Owner? Sign in with your account</a>
        </div>
      ) : (
        <div className="mt-6">
          <div className="mb-4 flex justify-center gap-3" aria-label={`${pin.length} digits entered`}>{Array.from({ length: Math.max(4, pin.length) }, (_, i) => <span key={i} className={`size-4 rounded-full ${i < pin.length ? "bg-ink" : "bg-ink/15"}`} />)}</div>
          {err && <p role="alert" className="mb-3 text-center text-sm text-danger">{err}</p>}
          <label className="sr-only" htmlFor="pin">PIN</label>
          <input id="pin" type="password" inputMode="numeric" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} onKeyDown={(e) => e.key === "Enter" && go()} className="sr-only" autoFocus />
          <div className="grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => press(d)} className="h-16 rounded-xl bg-white text-2xl font-semibold ring-1 ring-border active:bg-surface">{d}</button>)}
            <button type="button" onClick={() => { setWho(null); setPin(""); setErr(null); }} className="h-16 rounded-xl text-sm text-muted">Not me</button>
            <button type="button" onClick={() => press("0")} className="h-16 rounded-xl bg-white text-2xl font-semibold ring-1 ring-border active:bg-surface">0</button>
            <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="h-16 rounded-xl text-sm text-muted" aria-label="Delete digit">⌫</button>
          </div>
          <button type="button" disabled={pin.length < 4 || busy} onClick={() => go()} className="btn-primary mt-4 h-14 w-full">{busy ? "Checking…" : "Sign in"}</button>
        </div>
      )}
    </main>
  );
}
