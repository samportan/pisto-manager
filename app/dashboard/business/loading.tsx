import { LoadingShell } from "@/components/ui/load-state";
import { AnswerPageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <LoadingShell>
      <AnswerPageSkeleton />
    </LoadingShell>
  );
}
