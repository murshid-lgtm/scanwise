"use client";
import { useEffect } from "react";

/** Registers /sw.js (offline page + cached app files). Production only, so dev reloads stay fresh. */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
