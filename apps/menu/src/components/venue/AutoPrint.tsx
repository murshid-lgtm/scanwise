"use client";
import { useEffect } from "react";
export function AutoPrint() {
  useEffect(() => { const t = setTimeout(() => print(), 150); return () => clearTimeout(t); }, []);
  return null;
}
