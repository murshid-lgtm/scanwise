"use client";
import { useCallback, useEffect, useState } from "react";
import { connectPrinter, getPrinter, forgetPrinter, printerSupported } from "@/lib/client/printer";
import { useT } from "@/lib/client/staff-i18n";

export type PrinterState = { ready: boolean; supported: boolean; connect: () => Promise<void>; forget: () => void; error: string | null };

export function usePrinter(): PrinterState {
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setSupported(printerSupported()); getPrinter().then((p) => setReady(!!p)).catch(() => {}); }, []);
  const connect = useCallback(async () => {
    setError(null);
    try { await connectPrinter(); setReady(true); } catch (e) { if ((e as Error).name !== "NotFoundError") setError((e as Error).message); }
  }, []);
  const forget = useCallback(() => { forgetPrinter(); setReady(false); }, []);
  return { ready, supported, connect, forget, error };
}

export function PrinterButton({ printer, dark }: { printer: PrinterState; dark?: boolean }) {
  const t = useT();
  if (!printer.supported) return null;
  const cls = dark ? "btn btn-sm bg-white/10 text-white" : "btn-secondary btn-sm";
  return printer.ready
    ? <button type="button" className={cls} onClick={() => confirm(t("Disconnect the printer on this device?")) && printer.forget()} title={t("Printer connected")}><span className="me-1 inline-block size-2 rounded-full bg-success" />{t("Printer")}</button>
    : <button type="button" className={cls} onClick={printer.connect} title={printer.error ?? undefined}>{t("Connect printer")}</button>;
}
