import { Skeleton } from "@/components/ui/skeleton";

/*
 * One skeleton per view template, with the same shape as the real thing, so
 * nothing jumps when the data arrives.
 */

const NAME_WIDTHS = ["58%", "42%", "66%", "50%", "36%", "61%"];

export function HeaderSkeleton() {
  return (
    <div className="mb-6">
      <Skeleton className="h-8 w-40" />
    </div>
  );
}

/** Name and amount on one line, support below. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-card">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-[4.25rem] items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton index={i} className="h-3.5" style={{ width: NAME_WIDTHS[i % 6] }} />
            <Skeleton index={i + 1} className="h-3 w-1/3" />
          </div>
          <Skeleton index={i} className="h-4 w-14" />
        </div>
      ))}
    </div>
  );
}

export function ListPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
      <HeaderSkeleton />
      <Skeleton still index={1} className="mb-4 h-11 rounded-lg" />
      <ListSkeleton />
    </div>
  );
}

/** The question, the big figure, the lines that explain it. */
export function AnswerSkeleton() {
  return (
    <div>
      <Skeleton className="h-4 w-36" />
      <Skeleton index={1} className="mt-3 h-11 w-52" />
      <Skeleton index={2} className="mt-3 h-3.5 w-64 max-w-full" />
      <div className="mt-8 divide-y divide-border rounded-xl border border-border bg-card">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex min-h-14 items-center justify-between px-4">
            <Skeleton index={i + 2} className="h-3.5 w-32" />
            <Skeleton index={i + 2} className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnswerPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
      <HeaderSkeleton />
      <Skeleton still className="mb-8 h-12 rounded-lg" />
      <AnswerSkeleton />
    </div>
  );
}

/** Same grid and height as the product tiles. */
export function TilesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 10 }, (_, i) => (
        <div
          key={i}
          className="flex min-h-24 flex-col justify-between rounded-xl border border-border bg-card p-3"
        >
          <Skeleton index={i} className="h-3.5" style={{ width: `${70 - (i % 3) * 12}%` }} />
          <div className="flex items-center justify-between">
            <Skeleton index={i + 1} className="h-4 w-12" />
            <Skeleton index={i + 1} className="h-3 w-9" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SellSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6 md:pt-8">
      <Skeleton still className="h-[3.25rem] rounded-xl" />
      <Skeleton still index={1} className="mt-3 mb-3 h-11 rounded-lg" />
      <TilesSkeleton />
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 md:py-8">
      <HeaderSkeleton />
      <div className="space-y-5 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton index={i} className="h-3.5 w-24" />
            <Skeleton still index={i} className="h-11 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
