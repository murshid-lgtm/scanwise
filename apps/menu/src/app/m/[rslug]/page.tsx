import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";
import { GuestApp } from "@/components/guest/GuestApp";
import { guestProps } from "@/lib/restaurant/guest-page";

export const dynamic = "force-dynamic";

async function get(slug: string) {
  if (!/^[a-z0-9]{4,16}$/.test(slug)) return null;
  const [r] = await db.select().from(restaurants).where(eq(restaurants.slug, slug));
  return r ?? null;
}
export async function generateMetadata({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await get((await params).rslug);
  return { title: r ? `${r.name} — Menu` : "Menu", robots: { index: false } };
}

export default async function BrowseMenu({ params }: { params: Promise<{ rslug: string }> }) {
  const r = await get((await params).rslug);
  if (!r) notFound();
  const p = await guestProps(r);
  return <GuestApp restaurant={p.restaurant} menu={p.menu} table={null} initialLang={p.lang} />;
}
