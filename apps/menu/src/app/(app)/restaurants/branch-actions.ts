"use server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, restaurants } from "@core/db";
import { requireOwnedRestaurant } from "@/lib/restaurant/access";
import { syncMenu } from "@/lib/restaurant/branches";

/** Copy or refresh this restaurant's menu from another of the owner's restaurants. */
export async function syncMenuAction(rid: string, fd: FormData) {
  const { user, restaurant: branch } = await requireOwnedRestaurant(rid);
  const path = `/restaurants/${rid}/menu`;
  const sourceId = String(fd.get("sourceId") ?? "");
  const [main] = /^[0-9a-f-]{36}$/i.test(sourceId) ? await db.select().from(restaurants).where(and(eq(restaurants.id, sourceId), eq(restaurants.ownerId, user.id))) : [];
  if (!main || main.id === rid) redirect(`${path}?error=${encodeURIComponent("Pick the restaurant to copy the menu from.")}`);
  const res = await syncMenu(main, branch, { prices: fd.get("prices") === "on" });
  revalidatePath(path);
  redirect(`${path}?ok=${encodeURIComponent(`Menu synced from ${main.name}: ${res.added} added, ${res.updated} updated${res.hidden ? `, ${res.hidden} hidden` : ""}.`)}`);
}

export async function unlinkMenuAction(rid: string) {
  await requireOwnedRestaurant(rid);
  await db.update(restaurants).set({ menuSourceId: null }).where(eq(restaurants.id, rid));
  revalidatePath(`/restaurants/${rid}/menu`);
  redirect(`/restaurants/${rid}/menu?ok=${encodeURIComponent("This menu is now managed on its own.")}`);
}
