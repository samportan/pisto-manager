import { cn } from "@/lib/utils";

type SpinnerProps = {
  className?: string;
};

/** The coin going round its ring: a wait the person started (saving, exporting). */
export function Spinner({ className }: SpinnerProps) {
  return <span className={cn("coin-spin size-4", className)} aria-hidden />;
}
