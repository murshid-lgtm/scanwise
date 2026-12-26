"use server";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db, teamMembers, users } from "@core/db";
import { planOf } from "@core/lib/codes";
import { requireWorkspace, can, ROLES, WS_COOKIE } from "@/lib/workspace";

const back = (msg: { ok?: string; error?: string }): never => {
  revalidatePath("/dashboard/team");
  redirect(`/dashboard/team?${msg.error ? `error=${encodeURIComponent(msg.error)}` : `ok=${encodeURIComponent(msg.ok ?? "Saved.")}`}`);
};
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;

export async function inviteAction(fd: FormData) {
  const ws = await requireWorkspace();
  if (!can.manage(ws.role)) back({ error: "Only the owner or an admin can invite people." });
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const role = String(fd.get("role") ?? "editor");
  if (!EMAIL.test(email)) back({ error: "Enter a valid email address." });
  if (!(role in ROLES) || (role === "admin" && ws.role !== "owner")) back({ error: "Pick a role." });
  if (email === ws.owner.email?.toLowerCase()) back({ error: "That's the owner of this workspace." });
  const seats = planOf(ws.owner).seats;
  const members = await db.select({ id: teamMembers.id }).from(teamMembers).where(eq(teamMembers.ownerId, ws.owner.id));
  if (members.length + 1 >= seats) back({ error: seats <= 1 ? "Teams are on the Growth and Scale plans." : `Your plan includes ${seats} people. Upgrade to Scale for an unlimited team.` });
  await db.insert(teamMembers).values({ ownerId: ws.owner.id, email, role }).onConflictDoNothing();
  // someone who already has an account joins straight away
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (u) await db.update(teamMembers).set({ userId: u.id, joinedAt: new Date() }).where(and(eq(teamMembers.ownerId, ws.owner.id), eq(teamMembers.email, email)));
  back({ ok: `${email} invited. Send them the invite link below.` });
}

export async function setRoleAction(id: string, fd: FormData) {
  const ws = await requireWorkspace();
  if (!can.manage(ws.role)) back({ error: "Only the owner or an admin can change roles." });
  const role = String(fd.get("role") ?? "");
  if (!(role in ROLES) || (role === "admin" && ws.role !== "owner")) back({ error: "Pick a role." });
  await db.update(teamMembers).set({ role }).where(and(eq(teamMembers.id, id), eq(teamMembers.ownerId, ws.owner.id)));
  back({ ok: "Role changed." });
}

export async function removeMemberAction(id: string) {
  const ws = await requireWorkspace();
  if (!can.manage(ws.role)) back({ error: "Only the owner or an admin can remove people." });
  await db.delete(teamMembers).where(and(eq(teamMembers.id, id), eq(teamMembers.ownerId, ws.owner.id)));
  back({ ok: "Removed from the team." });
}

export async function renameWorkspaceAction(fd: FormData) {
  const ws = await requireWorkspace();
  if (ws.role !== "owner") back({ error: "Only the owner can rename the workspace." });
  await db.update(users).set({ workspaceName: String(fd.get("name") ?? "").trim().slice(0, 60) || null }).where(eq(users.id, ws.owner.id));
  back({ ok: "Workspace renamed." });
}

export async function leaveAction() {
  const ws = await requireWorkspace();
  if (ws.role === "owner") back({ error: "You own this workspace." });
  await db.delete(teamMembers).where(and(eq(teamMembers.ownerId, ws.owner.id), eq(teamMembers.userId, ws.me.id)));
  (await cookies()).delete(WS_COOKIE);
  redirect("/dashboard");
}
