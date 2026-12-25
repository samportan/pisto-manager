"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { refreshStockQueries } from "@/hooks/useProducts";
import { createStockAdjustment, getRecentUnsoldMovements } from "@/lib/db/stock-movements";

export type HouseItem = { product_id: string; quantity: number };

function useBusinessOrgId() {
  const { activeOrg, activeOrgId } = useActiveOrganization();
  return activeOrg.kind === "business" ? activeOrgId : null;
}

/** Used to show first what usually leaves the shelf without a sale. */
export function useUnsoldMovements(enabled: boolean) {
  const orgId = useBusinessOrgId();
  const query = useQuery({
    queryKey: ["stock-movements", "unsold", orgId],
    queryFn: () => getRecentUnsoldMovements(orgId!),
    enabled: enabled && !!orgId,
  });
  return { movements: query.data ?? [], isLoading: query.isPending };
}

/**
 * Takes products off the shelf for the owner's home, or puts them back
 * (direction "return"). Each product is its own database call, so one can fail
 * after others were saved: the result says which were done.
 */
export function useHouseUse() {
  const queryClient = useQueryClient();
  const orgId = useBusinessOrgId();

  const mutation = useMutation({
    mutationFn: async ({
      items,
      direction,
    }: {
      items: HouseItem[];
      direction: "take" | "return";
    }) => {
      if (!orgId) throw new Error("Must select a business organization.");
      const done: HouseItem[] = [];
      let error: unknown = null;
      for (const item of items) {
        try {
          await createStockAdjustment({
            organization_id: orgId,
            product_id: item.product_id,
            quantity_delta: direction === "take" ? -item.quantity : item.quantity,
            reason: "personal_use",
          });
          done.push(item);
        } catch (err) {
          error = err;
          break;
        }
      }
      return { done, error };
    },
    onSettled: () => refreshStockQueries(queryClient, orgId),
  });

  return { recordHouseUse: mutation.mutateAsync, isRecording: mutation.isPending };
}
