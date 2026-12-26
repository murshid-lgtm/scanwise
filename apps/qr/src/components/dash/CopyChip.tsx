"use client";
import { useState } from "react";
import { Icon } from "@core/components/icons";
export function CopyChip({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1600); }}
      className="group inline-flex max-w-full items-center gap-2 rounded-full bg-surface py-1.5 pl-3 pr-2 text-sm transition-colors hover:bg-accent-soft" title="Copy">
      <Icon name="link" className="size-4 shrink-0 text-muted" />
      <span className="truncate font-medium">{label ?? value.replace(/^https?:\/\//, "")}</span>
      <span className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors ${done ? "bg-accent" : "bg-white"}`}><Icon name={done ? "check" : "copy"} className="size-3.5" /></span>
      <span className="sr-only" aria-live="polite">{done ? "Copied" : ""}</span>
    </button>
  );
}
