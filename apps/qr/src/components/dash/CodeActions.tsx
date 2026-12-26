"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Icon } from "@core/components/icons";
import { Toast, type ToastMsg } from "./Toast";

export function CodeActions({ id, dynamic, status, name }: { id: string; dynamic: boolean; status: "active" | "paused"; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState<ToastMsg>(null);
  const say = (ok: boolean, t: string) => { setToast({ ok, t, id: Date.now() }); setTimeout(() => setToast(null), 3000); };
  async function call(url: string, init: RequestInit, done: (j: { id?: string }) => void) {
    setBusy(true);
    const res = await fetch(url, init); const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return say(false, j.error ?? "Something went wrong.");
    done(j);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {dynamic && (
        <button type="button" className="btn-secondary btn-sm" disabled={busy}
          onClick={() => call(`/api/codes/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: status === "paused" ? "active" : "paused" }) }, () => { say(true, status === "paused" ? "Switched back on." : "Paused."); router.refresh(); })}>
          <Icon name={status === "paused" ? "play" : "pause"} className="size-4" />{status === "paused" ? "Switch on" : "Pause"}
        </button>
      )}
      <button type="button" className="btn-secondary btn-sm" disabled={busy} onClick={() => call(`/api/codes/${id}/duplicate`, { method: "POST" }, (j) => router.push(`/dashboard/codes/${j.id}`))}>
        <Icon name="duplicate" className="size-4" />Duplicate
      </button>
      <button type="button" className="btn-ghost btn-sm text-danger" onClick={() => setConfirm(true)}><Icon name="trash" className="size-4" />Delete</button>
      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onKeyDown={(e) => e.key === "Escape" && setConfirm(false)}>
            <motion.div role="dialog" aria-modal="true" aria-labelledby="del-one" className="w-full max-w-md rounded-xl bg-white p-6 shadow-pop" initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}>
              <div className="grid size-11 place-items-center rounded-full bg-[#fde8e8] text-danger"><Icon name="trash" /></div>
              <h2 id="del-one" className="display-sm mt-4 text-2xl">Delete “{name}”?</h2>
              <p className="mt-2 text-muted">{dynamic ? "Printed copies stop working and its scan history is deleted. This can't be undone." : "It disappears from your list. Printed copies keep working."}</p>
              <div className="mt-6 flex justify-end gap-2">
                <button type="button" className="btn-secondary" autoFocus onClick={() => setConfirm(false)}>Cancel</button>
                <button type="button" className="btn-danger" disabled={busy} onClick={() => call(`/api/codes/${id}`, { method: "DELETE" }, () => { router.push("/dashboard"); router.refresh(); })}>{busy ? "Deleting…" : "Yes, delete"}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <Toast msg={toast} />
    </div>
  );
}
