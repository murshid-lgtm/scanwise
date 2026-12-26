import "server-only";
import { eq } from "drizzle-orm";
import { db, restaurants } from "@core/db";

export async function restaurantBySlug(slug: unknown) {
  if (typeof slug !== "string" || !/^[a-z0-9]{4,16}$/.test(slug)) return null;
  const [r] = await db.select().from(restaurants).where(eq(restaurants.slug, slug));
  return r ?? null;
}
