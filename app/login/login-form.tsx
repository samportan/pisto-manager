"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PendingLabel } from "@/components/ui/pending-label";
import { useT } from "@/hooks/useTranslations";
import { createClient } from "@/lib/client";
import { isNetworkError } from "@/lib/rpc-error-messages";
import { markSigningOut } from "@/lib/signing-out";
import { getSafeRedirectUrl } from "@/lib/safe-redirect";
import { isSupabaseConfigured } from "@/lib/supabase-config";

type LoginFormProps = {
  nextPath?: string;
  /** The session ended by itself: explain why this screen appeared. */
  sessionClosed?: boolean;
};

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;

export function LoginForm({ nextPath, sessionClosed }: LoginFormProps) {
  const router = useRouter();
  const { t } = useT();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutRemaining <= 0) return;
    const interval = setInterval(() => {
      setLockoutRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [lockoutRemaining]);

  function handleForgotPassword() {
    setError(null);
    setInfo(t("auth.forgotDisabledNotice"));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lockoutRemaining > 0) return;

    setError(null);
    setInfo(null);

    const form = e.currentTarget;
    const email = (
      form.elements.namedItem("email") as HTMLInputElement
    ).value
      .trim()
      .toLowerCase();
    const password = (
      form.elements.namedItem("password") as HTMLInputElement
    ).value;

    if (!email || !password) {
      setError(t("auth.invalidCredentials"));
      return;
    }

    // Input bounds check to mitigate payload inflation & hashing DoS
    if (email.length > 254 || password.length > 128) {
      setError(t("auth.invalidCredentials"));
      return;
    }

    setPending(true);

    if (!isSupabaseConfigured()) {
      setPending(false);
      setError(t("auth.supabaseNotConfigured"));
      return;
    }

    try {
      const supabase = createClient();
      const { error: signError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signError && isNetworkError(signError)) {
        setPending(false);
        setError(t("auth.offline"));
        return;
      }

      if (signError) {
        setPending(false);
        const nextFailed = failedAttempts + 1;
        setFailedAttempts(nextFailed);

        if (nextFailed >= MAX_FAILED_ATTEMPTS) {
          setLockoutRemaining(LOCKOUT_SECONDS);
          setFailedAttempts(0);
          setError(
            t("auth.rateLimitLockout", { seconds: LOCKOUT_SECONDS })
          );
        } else {
          // Normalize error to prevent user enumeration
          setError(t("auth.invalidCredentials"));
        }
        return;
      }

      // The button stays busy until the next screen takes over.
      markSigningOut(false);
      // Successful login: reset failed attempts and redirect safely
      setFailedAttempts(0);
      const safeTarget = getSafeRedirectUrl(nextPath, "/dashboard");
      router.push(safeTarget);
      router.refresh();
    } catch (err) {
      setPending(false);
      setError(t(isNetworkError(err) ? "auth.offline" : "auth.invalidCredentials"));
    }
  }

  const isLocked = lockoutRemaining > 0;

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {sessionClosed && !error && !info ? (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm" role="status">
          <span className="font-medium">{t("auth.closedTitle")}</span> {t("auth.closedBody")}
        </p>
      ) : null}
      {error ? (
        <p
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {info ? (
        <p
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm leading-relaxed"
          role="status"
        >
          {info}
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">{t("auth.email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          maxLength={254}
          disabled={isLocked || pending}
          placeholder={t("auth.emailPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="password">{t("auth.password")}</Label>
          <button
            type="button"
            className="-my-3 min-h-11 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            onClick={handleForgotPassword}
          >
            {t("auth.forgot")}
          </button>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          disabled={isLocked || pending}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={pending || isLocked}
        className="h-auto min-h-12 w-full py-2 whitespace-normal"
      >
        {isLocked ? (
          t("auth.rateLimitLockout", { seconds: lockoutRemaining })
        ) : pending ? (
          <PendingLabel label={t("auth.signingIn")} />
        ) : (
          t("auth.signIn")
        )}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        {t("auth.noAccount")}{" "}
        <Link
          href="/signup"
          className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4"
        >
          {t("auth.requestAccess")}
        </Link>
      </p>
    </form>
  );
}
