"use client";
import { createContext, useCallback, useContext } from "react";
import { UI_AR, type UiLang } from "./ui-words";

const Ctx = createContext<UiLang>("en");
/** Wraps a dashboard in the owner's language: Arabic also turns the layout right-to-left. */
export function UiLangProvider({ lang, children }: { lang: UiLang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}><div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="contents">{children}</div></Ctx.Provider>;
}
export const useUiLang = () => useContext(Ctx);
export function useUi() {
  const lang = useContext(Ctx);
  return useCallback((en: string) => (lang === "ar" ? UI_AR[en] ?? en : en), [lang]);
}
