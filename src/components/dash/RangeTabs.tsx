import Link from "next/link";
import { RANGES, type RangeKey } from "@/lib/analytics";
export function RangeTabs({ value, base }: { value: RangeKey; base: string }) {
  return (
    <nav aria-label="Date range" className="flex border border-ink text-sm">
      {(Object.keys(RANGES) as RangeKey[]).map((r) => (
        <Link key={r} href={`${base}${base.includes("?") ? "&" : "?"}range=${r}`} aria-current={r === value ? "true" : undefined} scroll={false}
          className={`px-3 py-1 ${r === value ? "bg-ink text-bg" : "hover:bg-surface"}`}>{r === "365d" ? "1y" : r}</Link>
      ))}
    </nav>
  );
}
