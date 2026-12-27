import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** The sheet of paper: one thing per line, amounts in a straight column. */
export function RowList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card",
        className
      )}
      {...props}
    />
  );
}

export type RowProps = {
  title: React.ReactNode;
  /** One line of support. */
  detail?: React.ReactNode;
  value?: React.ReactNode;
  /** Under the amount: a state in words ("Fiado", "Agotado"). */
  valueDetail?: React.ReactNode;
  /** The whole row opens it. */
  href?: string;
  onClick?: () => void;
  strong?: boolean;
  tone?: "default" | "in" | "out";
};

export function Row({
  title,
  detail,
  value,
  valueDetail,
  href,
  onClick,
  strong,
  tone = "default",
}: RowProps) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "line-clamp-2 text-sm [overflow-wrap:anywhere]",
            strong ? "font-semibold" : "font-medium"
          )}
        >
          {title}
        </span>
        {detail ? (
          <span className="mt-0.5 line-clamp-2 text-xs text-muted-foreground first-letter:uppercase">{detail}</span>
        ) : null}
      </span>
      {value != null || valueDetail ? (
        <span className="shrink-0 text-right">
          {value != null ? (
            <span
              className={cn(
                "block text-base tabular-nums",
                strong ? "font-semibold" : "font-medium",
                tone === "in" && "text-success",
                tone === "out" && "text-destructive"
              )}
            >
              {value}
            </span>
          ) : null}
          {valueDetail ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">{valueDetail}</span>
          ) : null}
        </span>
      ) : null}
      {href || onClick ? (
        <ChevronRight className="-mr-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
      ) : null}
    </>
  );
  const shape = "flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left";
  const press =
    "outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50";

  return (
    <li>
      {href ? (
        <Link href={href} className={cn(shape, press)}>
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(shape, press)}>
          {body}
        </button>
      ) : (
        <div className={shape}>{body}</div>
      )}
    </li>
  );
}

export function Section({
  title,
  note,
  action,
  children,
  className,
  ...props
}: {
  title: string;
  note?: React.ReactNode;
  action?: React.ReactNode;
} & Omit<React.ComponentProps<"section">, "title">) {
  return (
    <section className={className} {...props}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-medium">{title}</h2>
          {note ? <p className="mt-0.5 text-sm text-muted-foreground">{note}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
