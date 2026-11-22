"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function CodeActions({ id, dynamic, status }: { id: string; dynamic: boolean; status: "active" | "paused" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  async function call(url: string, init: RequestInit, after: (j: { id?: string }) => void) {
    setBusy(true); setErr("");
    const res = await fetch(url, init); const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(j.error ?? "Something went wrong.");
    after(j);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {dynamic && (
        <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => call(`/api/codes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: status === "paused" ? "active" : "paused" }) }, () => router.refresh())}>
          {status === "paused" ? "Switch on" : "Pause"}
        </button>
      )}
      <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => call(`/api/codes/${id}/duplicate`, { method: "POST" }, (j) => router.push(`/dashboard/codes/${j.id}`))}>Duplicate</button>
      {confirm ? (
        <span className="flex items-center gap-2 text-sm">Delete for good?
          <button type="button" className="btn-danger btn-sm" disabled={busy} onClick={() => call(`/api/codes/${id}`, { method: "DELETE" }, () => { router.push("/dashboard"); router.refresh(); })}>Yes, delete</button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirm(false)}>Cancel</button>
        </span>
      ) : <button type="button" className="btn-ghost btn-sm text-danger" onClick={() => setConfirm(true)}>Delete</button>}
      {err && <p className="w-full text-sm text-danger" role="alert">{err}</p>}
    </div>
  );
}
