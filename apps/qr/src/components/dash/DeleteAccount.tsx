"use client";
import { useState } from "react";
import { signOut } from "next-auth/react";
export function DeleteAccount({ email }: { email: string }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="space-y-3">
      <label htmlFor="confirm-email" className="label">Type <span className="font-mono">{email}</span> to confirm</label>
      <input id="confirm-email" className="input max-w-sm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
      <button type="button" className="btn-danger" disabled={typed.trim().toLowerCase() !== email.toLowerCase() || busy}
        onClick={async () => { setBusy(true); const r = await fetch("/api/account", { method: "DELETE" }); if (r.ok) await signOut({ redirectTo: "/" }); else { setBusy(false); setErr("Couldn't delete the account. Try again."); } }}>
        {busy ? "Deleting…" : "Delete my account and all codes"}
      </button>
    </div>
  );
}
