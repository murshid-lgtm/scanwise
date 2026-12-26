import { fmt } from "@/lib/restaurant/money";
import type { CloseTotals } from "@core/db";

export function ZReport({ t, cashExpected, cashCounted, float }: { t: CloseTotals; cashExpected: number; cashCounted?: number; float?: number }) {
  const row = (l: string, v: string, b?: boolean) => <div className={`flex justify-between py-1 ${b ? "font-semibold" : ""}`}><dt>{l}</dt><dd className="tabular-nums">{v}</dd></div>;
  const variance = cashCounted !== undefined ? cashCounted - (float ?? 0) - cashExpected : null;
  return (
    <dl className="divide-y divide-border text-sm">
      {row("Bills closed", String(t.tabs))}
      {t.covers > 0 && row("Guests", String(t.covers))}
      {row("Gross sales", fmt(t.gross))}
      {row("Discounts", `−${fmt(t.discounts)}`)}
      {row("Net sales", fmt(t.net), true)}
      {row("Service charge", fmt(t.service))}
      {t.tax > 0 && row("Tax", fmt(t.tax))}
      {row("Total billed", fmt(t.total), true)}
      {row("Tips", fmt(t.tips))}
      {Object.entries(t.byMethod).map(([m, v]) => row(`Taken by ${m} (incl. tips)`, fmt(v)))}
      {row("Items removed (voids)", `${t.voids} · ${fmt(t.voidValue)}`)}
      {row("Food cost (recipes)", `${fmt(t.cost)}${t.net ? ` · ${Math.round((t.cost / t.net) * 100)}%` : ""}`)}
      {t.expenses > 0 && row("Cash paid out (expenses today)", `−${fmt(t.expenses)}`)}
      {row("Cash expected in drawer", fmt(cashExpected), true)}
      {cashCounted !== undefined && row("Cash counted (minus float)", fmt(cashCounted - (float ?? 0)))}
      {variance !== null && <div className={`flex justify-between py-1 font-semibold ${variance === 0 ? "text-success" : "text-danger"}`}><dt>{variance === 0 ? "Drawer balances" : variance > 0 ? "Over" : "Short"}</dt><dd className="tabular-nums">{fmt(Math.abs(variance))}</dd></div>}
    </dl>
  );
}
