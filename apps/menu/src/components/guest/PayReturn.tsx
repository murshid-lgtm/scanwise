"use client";
import { useEffect, useState } from "react";

export function PayReturn({ pid, initial, back, receipt, name, online }: { pid: string; initial: string; back: string; receipt: string; name: string; online?: boolean }) {
  const [status, setStatus] = useState(initial);
  useEffect(() => {
    if (status !== "pending") return;
    const id = setInterval(async () => {
      const j = await fetch(`/api/pay/status/${pid}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (j?.status && j.status !== "pending") setStatus(j.status);
    }, 2000);
    return () => clearInterval(id);
  }, [pid, status]);
  const ok = status === "succeeded";
  return (
    <main className="grid min-h-dvh place-items-center bg-surface p-5">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-pop">
        <div className={`mx-auto grid size-16 place-items-center rounded-full text-3xl ${ok ? "bg-accent" : status === "pending" ? "bg-surface" : "bg-[#fde8e8]"}`}>{ok ? "✓" : status === "pending" ? "…" : "!"}</div>
        <h1 className="display-sm mt-4 text-2xl">{ok ? "Payment received" : status === "pending" ? "Checking your payment…" : "Payment didn't go through"}</h1>
        <p dir="rtl" className="mt-1 text-muted">{ok ? "تم استلام الدفع، شكراً لك" : status === "pending" ? "جارٍ التحقق من الدفع…" : "لم تتم عملية الدفع"}</p>
        <p className="mt-3 text-sm text-muted">{ok ? (online ? `${name} is preparing your order.` : `Thank you for dining at ${name}.`) : status === "pending" ? "This takes a few seconds." : online ? "No money was taken. You can pay when you collect." : "No money was taken. You can try again or pay the waiter."}</p>
        <div className="mt-6 grid gap-2">
          {ok && !online && <a href={receipt} className="btn-primary w-full">See receipt</a>}
          <a href={back} className={ok ? "btn-ghost w-full" : "btn-primary w-full"}>{online ? "Track your order" : "Back to the menu"}</a>
        </div>
      </div>
    </main>
  );
}
