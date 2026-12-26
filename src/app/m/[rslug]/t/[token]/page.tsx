import { notFound } from "next/navigation";
import { GuestApp } from "@/components/guest/GuestApp";
import { guestProps } from "@/lib/restaurant/guest-page";
import { tableByToken } from "@/lib/restaurant/guest";

export const dynamic = "force-dynamic";
export const metadata = { title: "Menu", robots: { index: false } };

export default async function TableMenu({ params }: { params: Promise<{ rslug: string; token: string }> }) {
  const { rslug, token } = await params;
  const row = await tableByToken(token);
  if (!row || row.restaurant.slug !== rslug) notFound();
  const p = await guestProps(row.restaurant);
  return <GuestApp restaurant={p.restaurant} menu={p.menu} table={{ token, label: row.table.label }} initialLang={p.lang} />;
}
