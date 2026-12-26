import "server-only";
import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db, restaurants, staff, type Restaurant, type Staff } from "@core/db";
import { currentUser, requireUser } from "@core/lib/codes";
import { readStaffCookie } from "./staff-auth";

export type Role = Staff["role"] | "owner";
export type Actor = { restaurant: Restaurant; role: Role; staffId: string | null; name: string };

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

/** Owner pages (setup, money). */
export async function requireOwnedRestaurant(rid: string) {
  const u = await requireUser();
  if (!isUuid(rid)) notFound();
  const [r] = await db.select().from(restaurants).where(and(eq(restaurants.id, rid), eq(restaurants.ownerId, u.id)));
  if (!r) notFound();
  return { user: u, restaurant: r };
}

/** Owner (signed in) or a staff member (PIN cookie) of this restaurant, or null. */
export async function venueActor(rid: string): Promise<Actor | null> {
  if (!isUuid(rid)) return null;
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, rid));
  if (!r) return null;
  const u = await currentUser();
  if (u && u.id === r.ownerId) return { restaurant: r, role: "owner", staffId: null, name: u.name || "Owner" };
  const t = await readStaffCookie();
  if (t && t.rid === rid) {
    const [s] = await db.select().from(staff).where(and(eq(staff.id, t.sid), eq(staff.restaurantId, rid), eq(staff.active, true)));
    if (s) return { restaurant: r, role: s.role, staffId: s.id, name: s.name };
  }
  return null;
}

export const CAN = {
  pos: ["owner", "manager", "cashier", "waiter"] as Role[],
  kitchen: ["owner", "manager", "kitchen", "waiter", "cashier"] as Role[],
  takePayment: ["owner", "manager", "cashier"] as Role[],
  discount: ["owner", "manager"] as Role[],
  void: ["owner", "manager"] as Role[],
  close: ["owner", "manager"] as Role[],
};

/** For venue pages: sends to the PIN screen when no one is signed in for this restaurant. */
export async function requireVenue(rid: string, roles: Role[]) {
  const a = await venueActor(rid);
  if (!a) redirect(`/venue/${rid}/login`);
  if (!roles.includes(a.role)) redirect(`/venue/${rid}?denied=1`);
  return a;
}

/** For venue API routes. */
export async function apiVenue(rid: string, roles: Role[]): Promise<Actor | Response> {
  const a = await venueActor(rid);
  if (!a) return Response.json({ error: "Sign in with your PIN first." }, { status: 401 });
  if (!roles.includes(a.role)) return Response.json({ error: "Your role can't do that. Ask a manager." }, { status: 403 });
  return a;
}
