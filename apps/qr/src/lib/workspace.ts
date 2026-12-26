import "server-only";
import { and, eq, isNull, isNotNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, users, teamMembers, type User } from "@core/db";
import { currentUser } from "@core/lib/codes";

/**
 * A workspace is one person's ScanWise account. Its owner pays and holds the codes; people they
 * invite work in it with a role. Everything in the dashboard runs against `ws.owner.id`.
 */
export type Role = "owner" | "admin" | "editor" | "viewer";
export type Workspace = { owner: User; me: User; role: Role };
export const ROLES: Record<Exclude<Role, "owner">, string> = { admin: "Admin: codes, team and domains", editor: "Editor: make and change codes", viewer: "Viewer: see codes and stats" };
export const can = {
  edit: (r: Role) => r !== "viewer",
  manage: (r: Role) => r === "owner" || r === "admin",
  billing: (r: Role) => r === "owner",
};
export const WS_COOKIE = "sw_ws";

/** Invitations sent to this person's email become memberships the first time they sign in. */
export async function claimInvites(me: User) {
  if (!me.email) return;
  await db.update(teamMembers).set({ userId: me.id, joinedAt: new Date() })
    .where(and(isNull(teamMembers.userId), sql`lower(${teamMembers.email}) = ${me.email.toLowerCase()}`));
}

export async function myTeams(me: User) {
  return db.select({ ownerId: teamMembers.ownerId, role: teamMembers.role, name: users.workspaceName, ownerName: users.name, ownerEmail: users.email })
    .from(teamMembers).innerJoin(users, eq(teamMembers.ownerId, users.id))
    .where(and(eq(teamMembers.userId, me.id), isNotNull(teamMembers.joinedAt)));
}

export async function currentWorkspace(): Promise<Workspace | null> {
  const me = await currentUser();
  if (!me) return null;
  const pick = (await cookies()).get(WS_COOKIE)?.value;
  if (pick && pick !== me.id) {
    const [m] = await db.select({ role: teamMembers.role, owner: users }).from(teamMembers).innerJoin(users, eq(teamMembers.ownerId, users.id))
      .where(and(eq(teamMembers.ownerId, pick), eq(teamMembers.userId, me.id), isNotNull(teamMembers.joinedAt)));
    if (m) return { owner: m.owner, me, role: (m.role as Role) in ROLES ? (m.role as Role) : "viewer" };
  }
  return { owner: me, me, role: "owner" };
}

export async function requireWorkspace() {
  const ws = await currentWorkspace();
  if (!ws) redirect("/login");
  return ws;
}

export const workspaceLabel = (u: Pick<User, "workspaceName" | "name" | "email">) => u.workspaceName || `${u.name || u.email?.split("@")[0] || "My"}'s codes`;
