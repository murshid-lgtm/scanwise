"use client";
import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "sw-install-dismissed";

/**
 * "Add to home screen" card for phones. Android/Chrome gets the real install prompt;
 * iPhone gets the two taps Safari needs. Never shown inside the installed app.
 */
export function InstallPrompt({ app, mark }: { app: string; mark: React.ReactNode }) {
  const [show, setShow] = useState<"android" | "ios" | null>(null);
  const [evt, setEvt] = useState<BIP | null>(null);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    const phone = matchMedia("(pointer: coarse)").matches && innerWidth < 1024;
    let dismissed = false;
    try { dismissed = Number(localStorage.getItem(KEY) ?? 0) > Date.now() - 14 * 86_400_000; } catch {}
    if (standalone || !phone || dismissed) return;
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios) { setShow("ios"); return; }
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIP); setShow("android"); };
    addEventListener("beforeinstallprompt", on);
    return () => removeEventListener("beforeinstallprompt", on);
  }, []);
  if (!show) return null;
  const close = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} setShow(null); };
  return (
    <div role="region" aria-label={`Install ${app}`} className="mb-4 lg:hidden">
      <div className="rounded-xl bg-ink p-3 text-white">
        <div className="flex items-center gap-3">
          <span className="shrink-0 [&>svg]:size-9">{mark}</span>
          <p className="min-w-0 flex-1 text-sm"><b>Get the {app} app</b><span className="block text-white/65">On your home screen, full screen.</span></p>
          {show === "android"
            ? <button type="button" className="btn-primary btn-sm press shrink-0" onClick={async () => { await evt?.prompt(); const c = await evt?.userChoice; if (c?.outcome === "accepted") setShow(null); }}>Install</button>
            : <button type="button" aria-expanded={help} className="btn-primary btn-sm press shrink-0" onClick={() => setHelp((h) => !h)}>How</button>}
          <button type="button" aria-label="Not now" onClick={close} className="press grid size-8 shrink-0 place-items-center rounded-full text-lg text-white/60">×</button>
        </div>
        {show === "ios" && help && (
          <ol className="mt-3 space-y-1.5 rounded-lg bg-white/10 p-3 text-sm">
            <li>1. Tap <b>Share</b> <svg aria-hidden viewBox="0 0 24 24" className="inline size-5 align-[-4px]" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg> in Safari&apos;s toolbar.</li>
            <li>2. Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>
          </ol>
        )}
      </div>
    </div>
  );
}
