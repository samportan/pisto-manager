"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { createCashCount } from "@/lib/db/cash-counts";

export function useCreateCashCount() {
  const queryClient = useQueryClient();
  const { userId } = useAuthUserId();
  const { activeOrg, activeOrgId } = useActiveOrganization();
  const orgId = activeOrg.kind === "business" ? activeOrgId : null;

  const mutation = useMutation({
    mutationFn: async (amounts: { cash_amount: number; bank_amount: number }) => {
      if (!userId || !orgId) throw new Error("Must sign in and select a business.");
      await createCashCount({ ...amounts, user_id: userId, organization_id: orgId });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["business-overview", orgId] }),
  });

  return { createCashCount: mutation.mutateAsync, isSaving: mutation.isPending };
}
