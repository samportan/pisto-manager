import { LoadingShell } from "@/components/ui/load-state";
import { FormPageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingShell>
      <FormPageSkeleton />
    </LoadingShell>
  );
}
