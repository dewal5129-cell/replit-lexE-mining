import { useState, type FormEvent } from "react";
import { api, type AppUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { LabelledInput } from "@/components/LabelledInput";

type Session = { token: string; user: AppUser };

export default function SignIn({
  needsSetup,
  notice,
  onSignedIn,
}: {
  needsSetup: boolean;
  notice: string | null;
  onSignedIn: (session: Session) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await api<Session>(needsSetup ? "/auth/setup" : "/auth/login", "POST", values));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen grid place-items-center bg-sidebar p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-card text-card-foreground rounded-lg p-8 space-y-5 shadow-lg">
        <div>
          <p className="text-sm text-muted-foreground">Lex Eden Solicitors</p>
          <h1 className="text-2xl font-serif font-bold mt-1">
            {needsSetup ? "First-time setup" : "Sign in to Matters"}
          </h1>
          {needsSetup && (
            <p className="text-sm text-muted-foreground mt-2">
              Create the administrator's login. You can add staff afterwards.
            </p>
          )}
        </div>
        {notice && <p role="status" className="text-sm">{notice}</p>}
        {needsSetup && (
          <>
            <LabelledInput label="Setup code" name="code" autoComplete="off" required />
            <LabelledInput label="Full name" name="name" autoComplete="name" required />
          </>
        )}
        <LabelledInput label="Email" name="email" type="email" autoComplete="username" required />
        <LabelledInput
          label="Password"
          name="password"
          type="password"
          autoComplete={needsSetup ? "new-password" : "current-password"}
          minLength={needsSetup ? 12 : undefined}
          hint={needsSetup ? "At least 12 characters" : undefined}
          required
        />
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? "Please wait" : needsSetup ? "Create login" : "Sign in"}
        </Button>
        {!needsSetup && (
          <p className="text-xs text-muted-foreground">Forgotten your password? Ask an administrator to reset it.</p>
        )}
      </form>
    </main>
  );
}
