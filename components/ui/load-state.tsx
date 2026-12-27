"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

const APPEAR_MS = 200;
const HOLD_MS = 300;
const SLOW_MS = 4000;
const STUCK_MS = 12000;

/** Once a skeleton has been seen it stays 0.3s, so it never flashes. */
function useHeldLoading(loading: boolean): boolean {
  const [shownAt, setShownAt] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (loading) {
      const timer = setTimeout(() => setShownAt(Date.now()), APPEAR_MS);
      return () => clearTimeout(timer);
    }
    if (shownAt === null) return;
    const left = Math.max(0, HOLD_MS - (Date.now() - shownAt));
    const timer = setTimeout(() => setShownAt(null), left);
    return () => clearTimeout(timer);
  }, [loading, shownAt]);

  return loading || shownAt !== null;
}

/** Tells the truth about a long wait: a note at 4s, a way out at 12s. */
function SlowNote({ onRetry }: { onRetry?: () => void }) {
  const { t } = useT();
  const [stage, setStage] = React.useState<0 | 1 | 2>(0);

  React.useEffect(() => {
    const slow = setTimeout(() => setStage(1), SLOW_MS);
    const stuck = setTimeout(() => setStage(2), STUCK_MS);
    return () => {
      clearTimeout(slow);
      clearTimeout(stuck);
    };
  }, []);

  return (
    <div role="status" className="text-sm text-muted-foreground">
      <span className={stage === 0 ? "sr-only motion-reduce:not-sr-only" : undefined}>
        {t(stage === 0 ? "common.loading" : "load.slow")}
      </span>
      {stage === 2 ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3 flex"
          onClick={() => (onRetry ? onRetry() : window.location.reload())}
        >
          <RotateCw aria-hidden />
          {t("load.retry")}
        </Button>
      ) : null}
    </div>
  );
}

/** Wraps a skeleton: appears after 0.2s and explains itself if the wait is long. */
export function LoadingShell({
  children,
  onRetry,
  className,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div aria-busy className={cn("appear-late", className)}>
      {children}
      <div className="pt-4">
        <SlowNote onRetry={onRetry} />
      </div>
    </div>
  );
}

/** A part that could not be read. Never show $0.00 in its place. */
export function LoadFailed({
  onRetry,
  className,
}: {
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useT();
  return (
    <div
      role="alert"
      className={cn("rounded-xl border border-border bg-card px-4 py-5", className)}
    >
      <p className="font-medium">{t("load.failedTitle")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("load.failedBody")}</p>
      <Button
        type="button"
        variant="outline"
        className="mt-4"
        onClick={() => (onRetry ? onRetry() : window.location.reload())}
      >
        <RotateCw aria-hidden />
        {t("load.retry")}
      </Button>
    </div>
  );
}

/** Loading, failed or ready: the three answers every screen that reads data must give. */
export function LoadState({
  loading,
  error,
  onRetry,
  skeleton,
  children,
}: {
  loading: boolean;
  error?: unknown;
  onRetry?: () => void;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  const held = useHeldLoading(loading);
  if (held) return <LoadingShell onRetry={onRetry}>{skeleton}</LoadingShell>;
  if (error) return <LoadFailed onRetry={onRetry} />;
  return <>{children}</>;
}

/** Nothing here yet, or nothing found: says why and what to do next. */
export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("py-10 text-center", className)}>
      <p className="font-medium text-balance">{title}</p>
      {body ? (
        <p className="mx-auto mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{body}</p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
