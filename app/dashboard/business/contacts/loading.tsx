import { LoadingShell } from "@/components/ui/load-state";
import { ListPageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingShell>
      <ListPageSkeleton />
    </LoadingShell>
  );
}
