import { LoadingShell } from "@/components/ui/load-state";
import { SellSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingShell>
      <SellSkeleton />
    </LoadingShell>
  );
}
