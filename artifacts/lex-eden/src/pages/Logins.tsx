import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { api, type AppUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { LabelledInput } from "@/components/LabelledInput";
import ChangePassword from "@/pages/ChangePassword";

type Change = { user: AppUser; oneTimePassword?: string };

function ManageLogins() {
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const { data: logins, isError } = useQuery({ queryKey: ["logins"], queryFn: () => api<AppUser[]>("/logins") });
  const [issued, setIssued] = useState<Change | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (request: Promise<Change>) => {
    setBusy(true);
    setError(null);
    setIssued(null);
    try {
      const change = await request;
      if (change.oneTimePassword) setIssued(change);
      await queryClient.invalidateQueries({ queryKey: ["logins"] });
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await run(api<Change>("/logins", "POST", Object.fromEntries(new FormData(form))))) form.reset();
  };

  return (
    <section className="space-y-6">
      <form onSubmit={add} className="bg-card border rounded-lg p-6 grid gap-4 md:grid-cols-[1fr_1fr_auto_auto] md:items-end">
        <LabelledInput label="Name" name="name" required />
        <LabelledInput label="Email" name="email" type="email" required />
        <label className="space-y-2 text-sm font-medium block">
          <span className="block">Access</span>
          <select name="role" defaultValue="staff" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="staff">Staff</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>Add login</Button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {issued && (
        <div role="status" className="border border-accent rounded-lg p-4 text-sm">
          One-time password for {issued.user.name}:{" "}
          <code className="font-mono font-semibold select-all">{issued.oneTimePassword}</code>
          <p className="text-muted-foreground mt-1">Give it to them privately. It is shown only once, and they choose their own at first sign-in.</p>
        </div>
      )}
      {isError && <p role="alert" className="text-sm">The logins couldn't be loaded.</p>}
      <ul className="bg-card border rounded-lg divide-y">
        {logins?.map((login) => (
          <li key={login.id} className="p-4 flex flex-wrap items-center gap-3 justify-between">
            <div className="min-w-0">
              <p className="font-medium">{login.name}</p>
              <p className="text-sm text-muted-foreground break-all">
                {login.email} · {login.role === "admin" ? "Administrator" : "Staff"}
                {!login.isActive && " · Turned off"}
              </p>
            </div>
            {login.id !== me.id && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run(api(`/logins/${login.id}`, "PATCH", { resetPassword: true }))}>
                  Reset password
                </Button>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => run(api(`/logins/${login.id}`, "PATCH", { isActive: !login.isActive }))}>
                  {login.isActive ? "Turn off" : "Turn on"}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Logins() {
  const { user } = useAuth();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif font-bold">Logins</h1>
        <p className="text-muted-foreground mt-1 text-sm">Signed in as {user.name} ({user.email})</p>
      </div>
      {user.role === "admin" && <ManageLogins />}
      <ChangePassword />
    </div>
  );
}
