import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, restaurants, staff } from "@core/db";
import { PinLogin } from "@/components/venue/PinLogin";

export default async function Login({ params }: { params: Promise<{ rid: string }> }) {
  const { rid } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(rid)) notFound();
  const [r] = await db.select().from(restaurants).where(eq(restaurants.id, rid));
  if (!r) notFound();
  const team = await db.select({ id: staff.id, name: staff.name, role: staff.role }).from(staff).where(and(eq(staff.restaurantId, rid), eq(staff.active, true))).orderBy(asc(staff.name));
  return <PinLogin rid={rid} name={r.name} team={team} />;
}
