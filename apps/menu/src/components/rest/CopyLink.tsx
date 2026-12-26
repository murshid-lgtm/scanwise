"use client";
import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-full bg-surface p-1 ps-4 text-sm">
      <span className="min-w-0 flex-1 truncate" dir="ltr">{url.replace(/^https?:\/\//, "")}</span>
      <button type="button" className="btn-dark btn-sm" onClick={() => navigator.clipboard.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); })}>{done ? "Copied" : "Copy"}</button>
    </div>
  );
}
