"use client";
import { useState } from "react";

export function LanguageSwitch({ current }: { current: "en" | "ar" }) {
  const [busy, setBusy] = useState(false);
  async function pick(locale: "en" | "ar") {
    if (locale === current) return;
    setBusy(true);
    await fetch("/api/account/locale", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale }) });
    location.reload();
  }
  return (
    <div role="radiogroup" aria-label="Language" className="inline-flex rounded-full bg-surface p-1 text-sm">
      {([["en", "English"], ["ar", "العربية"]] as const).map(([k, l]) => (
        <button key={k} type="button" role="radio" aria-checked={current === k} disabled={busy} lang={k} onClick={() => pick(k)}
          className={`press rounded-full px-5 py-2 font-medium ${current === k ? "bg-ink text-white" : "text-muted"}`}>{l}</button>
      ))}
    </div>
  );
}
