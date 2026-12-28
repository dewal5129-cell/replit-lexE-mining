import { useState, type FormEvent } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api, type AppUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { LabelledInput } from "@/components/LabelledInput";

export default function ChangePassword() {
  const { user, setUser, signOut } = useAuth();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (values.newPassword !== values.repeat) {
      setMessage({ ok: false, text: "The new passwords don't match" });
      return;
    }
    setBusy(true);
    try {
      const updated = await api<AppUser>("/auth/password", "POST", values);
      form.reset();
      setMessage({ ok: true, text: "Password changed" });
      setUser(updated);
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm bg-card border rounded-lg p-6 space-y-5">
      <h1 className="text-xl font-serif font-bold">
        {user.mustChangePassword ? "Choose your own password" : "Change your password"}
      </h1>
      <LabelledInput
        label={user.mustChangePassword ? "One-time password" : "Current password"}
        name="currentPassword" type="password" autoComplete="current-password" required
      />
      <LabelledInput label="New password" name="newPassword" type="password" autoComplete="new-password" minLength={12} hint="At least 12 characters" required />
      <LabelledInput label="Repeat new password" name="repeat" type="password" autoComplete="new-password" minLength={12} required />
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "" : "text-red-700 dark:text-red-300"}`}>{message.text}</p>
      )}
      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>Save password</Button>
        {user.mustChangePassword && <Button type="button" variant="ghost" onClick={signOut}>Sign out</Button>}
      </div>
    </form>
  );
}
