import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, getToken, setToken, type AppUser } from "@/lib/session";
import SignIn from "@/pages/SignIn";
import ChangePassword from "@/pages/ChangePassword";
import { Button } from "@/components/ui/button";

type Session = { token: string; user: AppUser };
type AuthValue = { user: AppUser; signOut: () => void; setUser: (user: AppUser) => void };

const AuthContext = createContext<AuthValue | null>(null);

export const SIGNED_OUT_EVENT = "lex-eden-signed-out";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AppUser | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [expired, setExpired] = useState(false);

  const load = useCallback(async () => {
    setState("loading");
    try {
      if (getToken()) {
        try {
          setUser(await api<AppUser>("/auth/me"));
          setState("ready");
          return;
        } catch (err) {
          if ((err as { status?: number }).status !== 401) throw err;
          setToken(null);
        }
      }
      setNeedsSetup((await api<{ needsSetup: boolean }>("/auth/status")).needsSetup);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => void load(), [load]);

  const clear = useCallback(() => {
    setToken(null);
    setUser(null);
    setNeedsSetup(false);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    const onExpired = () => {
      setExpired(true);
      clear();
    };
    addEventListener(SIGNED_OUT_EVENT, onExpired);
    return () => removeEventListener(SIGNED_OUT_EVENT, onExpired);
  }, [clear]);

  const signOut = () => {
    api("/auth/logout", "POST").catch(() => {});
    clear();
  };

  if (state === "loading") {
    return <p className="min-h-screen grid place-items-center text-sm text-muted-foreground">Loading</p>;
  }
  if (state === "error") {
    return (
      <div className="min-h-screen grid place-content-center gap-4 text-center p-6">
        <p>The app can't reach its database right now.</p>
        <Button onClick={() => void load()}>Try again</Button>
      </div>
    );
  }
  if (!user) {
    return (
      <SignIn
        needsSetup={needsSetup}
        notice={expired ? "Your session ended. Sign in again." : null}
        onSignedIn={(session: Session) => {
          setToken(session.token);
          setExpired(false);
          setNeedsSetup(false);
          setUser(session.user);
        }}
      />
    );
  }
  const value = { user, signOut, setUser };
  return (
    <AuthContext.Provider value={value}>
      {user.mustChangePassword ? (
        <main className="min-h-screen grid place-items-center p-6">
          <ChangePassword />
        </main>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
