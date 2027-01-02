import "server-only";
import { cookies } from "next/headers";
import type { UiLang } from "./ui-words";

export const LANG_COOKIE = "ui_lang";
/** The owner's dashboard language: the shared cookie first (set on both apps' domain), then their saved choice. */
export async function uiLangOf(user?: { locale?: string | null } | null): Promise<UiLang> {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c === "ar" || c === "en") return c;
  return user?.locale === "ar" ? "ar" : "en";
}
