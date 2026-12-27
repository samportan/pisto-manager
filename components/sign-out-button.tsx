"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/ui/pending-label";
import { useT } from "@/hooks/useTranslations";
import { createClient } from "@/lib/client";
import { markSigningOut } from "@/lib/signing-out";
import { isSupabaseConfigured } from "@/lib/supabase-config";

export function useSignOut() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const signOut = useCallback(async () => {
    setPending(true);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      markSigningOut(true);
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }, [router]);

  return { signOut, pending };
}

export function SignOutButton({ className }: { className?: string }) {
  const { t } = useT();
  const { signOut, pending } = useSignOut();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      onClick={signOut}
      className={className}
    >
      {pending ? <PendingLabel label={t("auth.signingOut")} /> : t("auth.signOut")}
    </Button>
  );
}
