"use client";

import * as React from "react";
import { createClient } from "@/lib/client";
import { isNetworkError } from "@/lib/rpc-error-messages";
import { isSigningOut } from "@/lib/signing-out";
import { isSupabaseConfigured } from "@/lib/supabase-config";

type AuthSessionContextValue = {
  userId: string | null;
  sessionReady: boolean;
};

const AuthSessionContext = React.createContext<AuthSessionContextValue>({
  userId: null,
  sessionReady: false,
});

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = React.useState<string | null>(null);
  const [sessionReady, setSessionReady] = React.useState(false);
  const fetchSeq = React.useRef(0);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) {
      setSessionReady(true);
      return;
    }

    const supabase = createClient();
    const seq = ++fetchSeq.current;

    void (async () => {
      const { data, error } = await supabase.auth.getUser();
      let id = data.user?.id ?? null;
      if (!id && error && isNetworkError(error)) {
        // No signal is not a closed session: trust the one saved on this phone.
        id = (await supabase.auth.getSession()).data.session?.user?.id ?? null;
      }
      if (seq !== fetchSeq.current) return;
      setUserId(id);
      setSessionReady(true);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUserId(session?.user?.id ?? null);
      // Closed by itself, not by the person: say so and come back to this screen.
      if (event === "SIGNED_OUT" && !isSigningOut()) {
        const next = encodeURIComponent(window.location.pathname);
        window.location.assign(`/login?closed=1&next=${next}`);
      }
    });

    return () => {
      fetchSeq.current += 1;
      subscription.unsubscribe();
    };
  }, []);

  const value = React.useMemo(
    () => ({ userId, sessionReady }),
    [userId, sessionReady]
  );

  return (
    <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>
  );
}

export function useAuthSession() {
  return React.useContext(AuthSessionContext);
}
