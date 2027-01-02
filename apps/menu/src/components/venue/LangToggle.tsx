"use client";
import { useStaffLang } from "@/lib/client/staff-i18n";

/** Switches this device's staff screens between English and Arabic. */
export function LangToggle({ className = "btn-secondary btn-sm" }: { className?: string }) {
  const lang = useStaffLang();
  return (
    <button type="button" className={className} lang={lang === "ar" ? "en" : "ar"} aria-label={lang === "ar" ? "English" : "العربية"}
      onClick={() => { document.cookie = `tw_lang=${lang === "ar" ? "en" : "ar"}; path=/; max-age=31536000; samesite=lax`; location.reload(); }}>
      {lang === "ar" ? "EN" : "ع"}
    </button>
  );
}
