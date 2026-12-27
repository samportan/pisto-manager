import * as React from "react";

import { cn } from "@/lib/utils";

/** The answer, before anything else: what it is, how much, and what that means. */
export function Answer({
  label,
  figure,
  negative,
  children,
}: {
  label: string;
  figure: string;
  negative?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section>
      <p className="text-base text-muted-foreground first-letter:uppercase">{label}</p>
      <p
        className={cn(
          "mt-1 leading-tight font-semibold tracking-[-0.03em] tabular-nums [overflow-wrap:anywhere]",
          figure.length > 11 ? "text-4xl sm:text-5xl" : "text-5xl",
          negative && "text-destructive"
        )}
      >
        {figure}
      </p>
      {children ? (
        <div className="mt-2 space-y-1 text-sm text-muted-foreground">{children}</div>
      ) : null}
    </section>
  );
}

/** "↑ 12% más que el mes anterior": arrow, number and word, never color alone. */
export function Change({ value, more, less }: { value: number; more: string; less: string }) {
  const rounded = Math.round(Math.abs(value));
  if (rounded === 0) return null;
  const up = value > 0;
  return (
    <p>
      <span className={cn("font-medium tabular-nums", up ? "text-success" : "text-destructive")}>
        {up ? "↑" : "↓"} {rounded}%
      </span>{" "}
      {up ? more : less}
    </p>
  );
}
