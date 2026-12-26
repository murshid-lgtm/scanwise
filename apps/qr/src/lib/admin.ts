import "server-only";
import { currentUser } from "@core/lib/codes";

/** People in ADMIN_EMAILS (comma-separated) can switch customers' plans on. */
export async function isAdmin() {
  const me = await currentUser();
  const list = (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  return me?.email && list.includes(me.email.toLowerCase()) ? me : null;
}
