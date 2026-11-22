import Link from "next/link";
import { RANGES, type RangeKey } from "@/lib/analytics";
export function RangeTabs({ value, base }: { value: RangeKey; base: string }) {
  return (
    <nav aria-label="Date range" className="flex rounded-md bg-bg p-1 text-sm font-bold shadow-card">
      {(Object.keys(RANGES) as RangeKey[]).map((r) => (
        <Link key={r} href={`${base}${base.includes("?") ? "&" : "?"}range=${r}`} aria-current={r === value ? "true" : undefined} scroll={false}
          className={`rounded-sm px-3 py-1 ${r === value ? "bg-accent text-on-accent" : "text-muted hover:text-ink"}`}>{r === "365d" ? "1y" : r}</Link>
      ))}
    </nav>
  );
}
