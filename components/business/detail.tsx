import * as React from "react";

import { cn } from "@/lib/utils";

/** The answer of a detail: how much it was and how it stands. */
export function DetailTotal({
  amount,
  status,
  children,
}: {
  amount: string;
  status: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-4xl leading-tight font-semibold tracking-[-0.02em] tabular-nums [overflow-wrap:anywhere]">
        {amount}
      </p>
      <p className="mt-1 text-base">{status}</p>
      {children ? <p className="mt-0.5 text-sm text-muted-foreground">{children}</p> : null}
    </div>
  );
}

export type Fact = [label: string, value: React.ReactNode] | null | false;

/** Label on the left, value on the right. */
export function Facts({ items, className }: { items: Fact[]; className?: string }) {
  const shown = items.filter((item): item is [string, React.ReactNode] => !!item);
  if (shown.length === 0) return null;
  return (
    <dl className={cn("divide-y divide-border border-y border-border text-sm", className)}>
      {shown.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-right tabular-nums [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Subtotal, extras and the total that matters, at the end of a form. */
export function Totals({
  rows,
  label,
  total,
}: {
  rows: Fact[];
  label: string;
  total: string;
}) {
  const shown = rows.filter((row): row is [string, React.ReactNode] => !!row);
  return (
    <dl className="space-y-2 border-t border-border pt-4 text-sm tabular-nums">
      {shown.map(([name, value]) => (
        <div key={name} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-base font-medium">{label}</dt>
        <dd className="text-2xl font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">
          {total}
        </dd>
      </div>
    </dl>
  );
}
