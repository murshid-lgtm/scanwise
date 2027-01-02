import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { StaffLang } from "@/lib/client/staff-i18n";
import { extrasOf } from "@/lib/restaurant/extras";

export const metadata = { title: "Restaurant", robots: { index: false } };
export const viewport = { themeColor: "#18181b" };

/** Staff screens speak the restaurant's chosen language; a device can switch with the ع / EN button (cookie tw_lang). */
export default async function VenueLayout({ children, params }: { children: React.ReactNode; params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  const device = (await cookies()).get("tw_lang")?.value;
  let lang: "en" | "ar" = device === "ar" ? "ar" : "en";
  if (device !== "ar" && device !== "en" && /^[0-9a-f-]{36}$/i.test(rid)) {
    const [r] = await db.select({ extras: restaurants.extras }).from(restaurants).where(eq(restaurants.id, rid));
    if (r) lang = extrasOf(r).staffLocale;
  }
  return <StaffLang lang={lang}><div className="min-h-dvh bg-surface">{children}</div></StaffLang>;
}
