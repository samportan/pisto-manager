import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

type PendingLabelProps = {
  label: string;
  className?: string;
  spinnerClassName?: string;
};

/** `data-slot` lets the button keep its color while it works, instead of looking disabled. */
export function PendingLabel({ label, className, spinnerClassName }: PendingLabelProps) {
  return (
    <span data-slot="pending" className={cn("inline-flex items-center gap-2.5", className)}>
      <Spinner className={spinnerClassName} />
      {label}
    </span>
  );
}
