import Link from "next/link";
import { RANGES, type RangeKey } from "@/lib/analytics";
const LABEL: Record<RangeKey, string> = { "7d": "7 days", "30d": "30 days", "90d": "90 days", "365d": "1 year" };
export function RangeTabs({ value, base }: { value: RangeKey; base: string }) {
  return (
    <nav aria-label="Date range" className="flex rounded-full bg-white p-1 text-sm ring-1 ring-border">
      {(Object.keys(RANGES) as RangeKey[]).map((r) => (
        <Link key={r} href={`${base}${base.includes("?") ? "&" : "?"}range=${r}`} aria-current={r === value ? "true" : undefined} scroll={false}
          className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${r === value ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>{LABEL[r]}</Link>
      ))}
    </nav>
  );
}
