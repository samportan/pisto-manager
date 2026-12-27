"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelPendingPurchase,
  createPurchaseWithItems,
  getPurchasesAround,
  getPurchasesByOrgId,
  listPurchasesPaginated,
  receivePurchase,
  softDeletePurchase,
  updatePendingPurchase,
  updateReceivedPurchase,
  type CreatePurchaseArgs,
  type ListPurchasesOptions,
  type ReceivePurchaseArgs,
  type UpdatePendingPurchaseArgs,
  type UpdateReceivedPurchaseArgs,
  type PurchasesListFilters,
} from "@/lib/db/purchases";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { refreshStockQueries } from "@/hooks/useProducts";
import { findRepeatedPurchase, type RecentPurchase } from "@/lib/repeated-purchase";

export const purchasesKeys = {
  all: (orgId: string, opts?: ListPurchasesOptions) =>
    ["purchases", orgId, opts?.includeDeleted ? "with-deleted" : "active"] as const,
  paginated: (orgId: string, page: number, pageSize: number, filters?: PurchasesListFilters) =>
    ["purchases", orgId, "paginated", page, pageSize, filters] as const,
};

function usePurchasesOrgId() {
  const { activeOrg, activeOrgId } = useActiveOrganization();
  const orgId = activeOrg.kind === "business" ? activeOrgId : null;
  return orgId;
}

function useInvalidatePurchases() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();

  return () => {
    if (!orgId) return;
    void queryClient.invalidateQueries({ queryKey: ["purchases", orgId] });
    void queryClient.invalidateQueries({ queryKey: ["business-overview", orgId] });
    void queryClient.invalidateQueries({ queryKey: ["product-insights-agg", orgId] });
    void queryClient.invalidateQueries({ queryKey: ["supplier-balances", orgId] });
  };
}

function refetchProductsIfNeeded(
  queryClient: ReturnType<typeof useQueryClient>,
  orgId: string | null,
  affectsStock: boolean
) {
  if (affectsStock) {
    refreshStockQueries(queryClient, orgId);
  }
}

export function usePurchases(opts?: ListPurchasesOptions & { fetchList?: boolean }) {
  const queryClient = useQueryClient();
  const { userId, sessionReady } = useAuthUserId();
  const includeDeleted = opts?.includeDeleted ?? false;
  const fetchList = opts?.fetchList ?? false;
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const query = useQuery({
    queryKey: orgId ? purchasesKeys.all(orgId, opts) : ["purchases", "idle"],
    queryFn: () => getPurchasesByOrgId(orgId!, { includeDeleted }),
    enabled: sessionReady && !!userId && !!orgId && fetchList,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: Omit<CreatePurchaseArgs, "organization_id">) => {
      if (!orgId) throw new Error("Must select a business organization.");
      return createPurchaseWithItems({ ...payload, organization_id: orgId });
    },
    onSuccess: (_data, variables) => {
      invalidate();
      refetchProductsIfNeeded(
        queryClient,
        orgId,
        variables.receipt_status === "received"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeletePurchase(id),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
      refetchProductsIfNeeded(queryClient, orgId, true);
    },
  });

  /** Never blocks a purchase: with no signal or a slow answer, there is no warning. */
  async function findRepeated(
    draft: Parameters<typeof findRepeatedPurchase>[0]
  ): Promise<RecentPurchase | null> {
    if (!orgId) return null;
    try {
      const recent = await Promise.race([
        getPurchasesAround(orgId, draft.date),
        new Promise<RecentPurchase[]>((resolve) => setTimeout(() => resolve([]), 4000)),
      ]);
      return findRepeatedPurchase(draft, recent);
    } catch {
      return null;
    }
  }

  return {
    findRepeated,
    purchases: query.data ?? [],
    isLoading: query.isPending && !query.data,
    isFetching: query.isFetching,
    error: query.data ? null : query.error,
    refetch: query.refetch,
    createPurchaseWithItems: createMutation.mutateAsync,
    deletePurchase: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

export function useDeletePurchase() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeletePurchase(id),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
      refetchProductsIfNeeded(queryClient, orgId, true);
    },
  });

  return {
    deletePurchase: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}

export function useUpdatePendingPurchase() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const mutation = useMutation({
    mutationFn: (args: UpdatePendingPurchaseArgs) => updatePendingPurchase(args),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
    },
  });

  return {
    updatePendingPurchase: mutation.mutateAsync,
    isUpdating: mutation.isPending,
  };
}

export function useReceivePurchase() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const mutation = useMutation({
    mutationFn: (args: ReceivePurchaseArgs) => receivePurchase(args),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
      refetchProductsIfNeeded(queryClient, orgId, true);
    },
  });

  return {
    receivePurchase: mutation.mutateAsync,
    isReceiving: mutation.isPending,
  };
}

export function useUpdateReceivedPurchase() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const mutation = useMutation({
    mutationFn: (args: UpdateReceivedPurchaseArgs) => updateReceivedPurchase(args),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
      refetchProductsIfNeeded(queryClient, orgId, true);
    },
  });

  return {
    updateReceivedPurchase: mutation.mutateAsync,
    isUpdating: mutation.isPending,
  };
}

export function useCancelPendingPurchase() {
  const queryClient = useQueryClient();
  const orgId = usePurchasesOrgId();
  const invalidate = useInvalidatePurchases();

  const mutation = useMutation({
    mutationFn: (id: string) => cancelPendingPurchase(id),
    onSuccess: () => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["purchase-items"] });
    },
  });

  return {
    cancelPendingPurchase: mutation.mutateAsync,
    isCancelling: mutation.isPending,
  };
}

export function usePurchasesPaginated(
  page: number,
  pageSize: number,
  filters?: PurchasesListFilters
) {
  const { userId, sessionReady } = useAuthUserId();
  const orgId = usePurchasesOrgId();

  const query = useQuery({
    queryKey: orgId
      ? purchasesKeys.paginated(orgId, page, pageSize, filters)
      : ["purchases", "paginated", "idle"],
    queryFn: () => listPurchasesPaginated(orgId!, page, pageSize, filters),
    enabled: sessionReady && !!userId && !!orgId,
    placeholderData: (prev) => prev,
  });

  return {
    result: query.data,
    isLoading: query.isPending && !query.data,
    isPageLoading: query.isFetching && (query.isPlaceholderData || !query.data),
    isRefreshing: query.isFetching && !!query.data && !query.isPlaceholderData,
    isFetching: query.isFetching,
    error: query.data ? null : query.error,
    refetch: query.refetch,
  };
}
