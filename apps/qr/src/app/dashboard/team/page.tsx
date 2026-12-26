import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, teamMembers, users } from "@core/db";
import { planOf, appUrl } from "@core/lib/codes";
import { PageHeader } from "@core/components/PageHeader";
import { Flash } from "@core/components/ui/Flash";
import { Submit, ConfirmSubmit } from "@core/components/ui/forms";
import { CopyChip } from "@/components/dash/CopyChip";
import { requireWorkspace, can, ROLES, workspaceLabel } from "@/lib/workspace";
import { inviteAction, setRoleAction, removeMemberAction, renameWorkspaceAction, leaveAction } from "./actions";

export const metadata = { title: "Team" };

export default async function Team({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ws = await requireWorkspace();
  const sp = await searchParams;
  const plan = planOf(ws.owner);
  const list = await db.select({ m: teamMembers, name: users.name, image: users.image }).from(teamMembers).leftJoin(users, eq(teamMembers.userId, users.id)).where(eq(teamMembers.ownerId, ws.owner.id)).orderBy(asc(teamMembers.invitedAt));
  const manage = can.manage(ws.role);
  const seatsLeft = Math.max(0, plan.seats - 1 - list.length);
  const invite = `${appUrl()}/login?next=/dashboard`;

  return (
    <div className="space-y-6">
      <PageHeader title="Team" subtitle={`People who work in ${workspaceLabel(ws.owner)}. They sign in with their own Google account and see the same codes and stats.`} />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-xl bg-white p-5 ring-1 ring-border">
          <ul className="divide-y divide-border">
            <li className="flex items-center gap-3 py-3">
              <span className="grid size-10 place-items-center rounded-full bg-accent font-semibold">{(ws.owner.name || ws.owner.email || "?").slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{ws.owner.name || ws.owner.email}</p><p className="truncate text-sm text-muted">{ws.owner.email}</p></div>
              <span className="chip bg-ink text-white">Owner</span>
            </li>
            {list.map(({ m, name }) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid size-10 place-items-center rounded-full bg-surface font-semibold">{(name || m.email).slice(0, 1).toUpperCase()}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{name || m.email}</p><p className="truncate text-sm text-muted">{m.email}{m.joinedAt ? "" : " · invited, not joined yet"}</p></div>
                {manage ? (
                  <form action={setRoleAction.bind(null, m.id)} className="flex items-center gap-1.5">
                    <select name="role" defaultValue={m.role} aria-label={`Role for ${m.email}`} className="input h-9 w-auto px-2 text-sm">{Object.keys(ROLES).filter((r) => r !== "admin" || ws.role === "owner" || m.role === "admin").map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}</select>
                    <button className="btn-secondary btn-sm">Save</button>
                  </form>
                ) : <span className="chip bg-surface capitalize">{m.role}</span>}
                {manage && <form action={removeMemberAction.bind(null, m.id)}><ConfirmSubmit message={`Remove ${m.email} from the team?`}>Remove</ConfirmSubmit></form>}
              </li>
            ))}
          </ul>
          {list.length === 0 && <p className="py-4 text-sm text-muted">Just you so far.</p>}
          {ws.role !== "owner" && <form action={leaveAction} className="mt-4"><ConfirmSubmit message="Leave this workspace?" className="btn-ghost btn-sm text-danger">Leave this workspace</ConfirmSubmit></form>}
        </section>
        <div className="space-y-5">
          {manage && (plan.seats > 1 ? (
            <form action={inviteAction} className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-border">
              <div className="flex items-baseline justify-between"><h2 className="display-sm text-2xl">Invite someone</h2><span className="text-sm text-muted">{plan.seats >= 1000 ? "Unlimited seats" : `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} left`}</span></div>
              <div><label className="label" htmlFor="em">Their Google email</label><input id="em" name="email" type="email" required className="input" placeholder="name@company.com" /></div>
              <div><label className="label" htmlFor="ro">Role</label><select id="ro" name="role" defaultValue="editor" className="input">{Object.entries(ROLES).filter(([r]) => r !== "admin" || ws.role === "owner").map(([r, l]) => <option key={r} value={r}>{l}</option>)}</select></div>
              <Submit className="btn-primary w-full">Send invite</Submit>
              <div><p className="label">Invite link</p><CopyChip value={invite} /><p className="hint">They sign in with the email you invited and land in this workspace.</p></div>
            </form>
          ) : (
            <div className="ink-sheen rounded-xl p-6 text-white">
              <h2 className="display-sm text-2xl">Work on codes together</h2>
              <p className="mt-2 text-white/70">Invite colleagues or clients as admins, editors or viewers. Teams are on Growth (5 people) and Scale (unlimited).</p>
              <Link href="/dashboard/billing" className="btn-primary mt-4">See plans</Link>
            </div>
          ))}
          {ws.role === "owner" && (
            <form action={renameWorkspaceAction} className="space-y-3 rounded-xl bg-white p-5 ring-1 ring-border">
              <label className="label" htmlFor="wn">Workspace name</label>
              <input id="wn" name="name" defaultValue={ws.owner.workspaceName ?? ""} placeholder={workspaceLabel(ws.owner)} maxLength={60} className="input" />
              <Submit className="btn-secondary">Rename</Submit>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
