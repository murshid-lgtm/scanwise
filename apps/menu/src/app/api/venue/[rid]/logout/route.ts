import { clearStaffCookie } from "@/lib/restaurant/staff-auth";
export async function POST() {
  await clearStaffCookie();
  return Response.json({ ok: true });
}
