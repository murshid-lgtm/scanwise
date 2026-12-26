"use server";
import { eq } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, users } from "@core/db";
import { isAdmin } from "@/lib/admin";
import { PLAN_IDS, MENU_PLAN_IDS, type PlanId, type MenuPlanId } from "@core/lib/plans";
import { setPlan, setMenuPlan } from "@core/lib/billing";

/** Switch a customer's plan on by hand after they've paid (bank transfer or cash, arranged on WhatsApp). */
export async function setPlansAction(userId: string, fd: FormData) {
  if (!(await isAdmin())) notFound();
  const qr = String(fd.get("plan")) as PlanId, menu = String(fd.get("menuPlan")) as MenuPlanId;
  const interval = fd.get("interval") === "yearly" ? "yearly" : "monthly";
  const until = /^\d{4}-\d{2}-\d{2}$/.test(String(fd.get("until") ?? "")) ? new Date(`${fd.get("until")}T23:59:59+03:00`) : null;
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u || !PLAN_IDS.includes(qr) || !MENU_PLAN_IDS.includes(menu)) redirect("/dashboard/admin?error=Check+the+plans.");
  if (qr !== u.plan || until) await setPlan(u.id, qr, { planInterval: qr === "free" ? null : interval, planPeriodEnd: qr === "free" ? null : until, cancelAtPeriodEnd: false });
  if (menu !== u.menuPlan || until) await setMenuPlan(u.id, menu, { menuPlanInterval: menu === "free" ? null : interval, menuPlanPeriodEnd: menu === "free" ? null : until, menuCancelAtPeriodEnd: false });
  revalidatePath("/dashboard/admin");
  redirect(`/dashboard/admin?q=${encodeURIComponent(u.email ?? "")}&ok=${encodeURIComponent(`Saved plans for ${u.email}.`)}`);
}
