import { requireUser } from "@/lib/codes";
import { DeleteAccount } from "@/components/dash/DeleteAccount";

export default async function Settings() {
  const u = await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Settings</h1>
      <section className="card p-5">
        <h2 className="font-extrabold">Account</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[140px_1fr]">
          <dt className="text-muted">Name</dt><dd className="font-semibold">{u.name ?? "—"}</dd>
          <dt className="text-muted">Email</dt><dd className="font-semibold">{u.email}</dd>
          <dt className="text-muted">Member since</dt><dd className="font-semibold">{u.createdAt.toLocaleDateString("en", { dateStyle: "medium" })}</dd>
        </dl>
      </section>
      <section className="card border-danger/30 p-5">
        <h2 className="font-extrabold text-danger">Delete account</h2>
        <p className="mt-1 mb-4 text-sm text-muted">Removes your codes, logos and scan history for good, and cancels any paid plan. Editable codes stop working; static codes you&apos;ve printed keep working.</p>
        <DeleteAccount email={u.email ?? ""} />
      </section>
    </div>
  );
}
