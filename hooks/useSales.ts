"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSaleWithItems,
  getCustomerBalances,
  getOpenSalesByCustomer,
  getSalesByOrgId,
  listSalesPaginated,
  softDeleteSale,
  type CollectionMode,
  type ListSalesOptions,
  type PaymentMethod,
  type SaleLineInput,
  type SalesListFilters,
} from "@/lib/db/sales";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { refreshStockQueries, subtractSoldStock } from "@/hooks/useProducts";
import { salePaymentKeys } from "@/hooks/useSalePayments";

export const salesKeys = {
  all: (orgId: string, opts?: ListSalesOptions) =>
    ["sales", orgId, opts?.includeDeleted ? "with-deleted" : "active"] as const,
  paginated: (orgId: string, page: number, pageSize: number, filters?: SalesListFilters) =>
    ["sales", orgId, "paginated", page, pageSize, filters] as const,
};

export const customerBalanceKeys = {
  all: (orgId: string) => ["customer-balances", orgId] as const,
};

function useSalesOrgId() {
  const { activeOrg, activeOrgId } = useActiveOrganization();
  const orgId = activeOrg.kind === "business" ? activeOrgId : null;
  return orgId;
}

function useInvalidateSales() {
  const queryClient = useQueryClient();
  const orgId = useSalesOrgId();

  return () => {
    if (!orgId) return;
    void queryClient.invalidateQueries({ queryKey: ["sales", orgId] });
    void queryClient.invalidateQueries({ queryKey: customerBalanceKeys.all(orgId) });
    void queryClient.invalidateQueries({ queryKey: ["business-overview", orgId] });
    void queryClient.invalidateQueries({ queryKey: ["sale-insights", orgId] });
    void queryClient.invalidateQueries({ queryKey: ["product-insights-agg", orgId] });
  };
}

export function useCustomerBalances() {
  const { userId, sessionReady } = useAuthUserId();
  const orgId = useSalesOrgId();

  const query = useQuery({
    queryKey: orgId ? customerBalanceKeys.all(orgId) : ["customer-balances", "idle"],
    queryFn: () => getCustomerBalances(orgId!),
    enabled: sessionReady && !!userId && !!orgId,
  });

  return {
    balances: query.data ?? [],
    balanceByCustomer: new Map((query.data ?? []).map((b) => [b.customer_id, b])),
    isLoading: query.isPending && !query.data,
    error: query.data ? null : query.error,
    refetch: query.refetch,
  };
}

export function useOpenSalesByCustomer(customerId: string | null) {
  const { userId, sessionReady } = useAuthUserId();
  const orgId = useSalesOrgId();

  const query = useQuery({
    queryKey:
      orgId && customerId
        ? salePaymentKeys.openByCustomer(orgId, customerId)
        : ["open-sales", "idle"],
    queryFn: () => getOpenSalesByCustomer(orgId!, customerId!),
    enabled: sessionReady && !!userId && !!orgId && !!customerId,
  });

  return {
    sales: query.data ?? [],
    isLoading: query.isPending && !query.data,
    error: query.data ? null : query.error,
    refetch: query.refetch,
  };
}

export function useSales(opts?: ListSalesOptions & { fetchList?: boolean }) {
  const queryClient = useQueryClient();
  const { userId, sessionReady } = useAuthUserId();
  const includeDeleted = opts?.includeDeleted ?? false;
  const fetchList = opts?.fetchList ?? false;
  const orgId = useSalesOrgId();
  const invalidate = useInvalidateSales();

  const query = useQuery({
    queryKey: orgId ? salesKeys.all(orgId, opts) : ["sales", "idle"],
    queryFn: () => getSalesByOrgId(orgId!, { includeDeleted }),
    enabled: sessionReady && !!userId && !!orgId && fetchList,
  });

  const createMutation = useMutation({
    mutationFn: async (payload: {
      customer_id: string | null;
      date: string;
      notes: string | null;
      payment_method: PaymentMethod;
      apply_card_surcharge: boolean;
      amount_paid: number | null;
      items: SaleLineInput[];
    }) => {
      if (!orgId) throw new Error("Must select a business organization.");
      return createSaleWithItems({ ...payload, organization_id: orgId });
    },
    onSuccess: (_sale, payload) => {
      subtractSoldStock(queryClient, orgId, payload.items);
      invalidate();
      refreshStockQueries(queryClient, orgId);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeleteSale(id),
    onSuccess: (_data, saleId) => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["sale-items"] });
      void queryClient.invalidateQueries({ queryKey: salePaymentKeys.bySale(saleId) });
      refreshStockQueries(queryClient, orgId);
    },
  });

  return {
    sales: query.data ?? [],
    isLoading: query.isPending && !query.data,
    isFetching: query.isFetching,
    error: query.data ? null : query.error,
    refetch: query.refetch,
    createSaleWithItems: createMutation.mutateAsync,
    deleteSale: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}

export function useDeleteSale() {
  const queryClient = useQueryClient();
  const orgId = useSalesOrgId();
  const invalidate = useInvalidateSales();

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeleteSale(id),
    onSuccess: (_data, saleId) => {
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ["sale-items"] });
      void queryClient.invalidateQueries({ queryKey: salePaymentKeys.bySale(saleId) });
      refreshStockQueries(queryClient, orgId);
    },
  });

  return {
    deleteSale: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}

export function useSalesPaginated(
  page: number,
  pageSize: number,
  filters?: SalesListFilters
) {
  const { userId, sessionReady } = useAuthUserId();
  const orgId = useSalesOrgId();

  const query = useQuery({
    queryKey: orgId
      ? salesKeys.paginated(orgId, page, pageSize, filters)
      : ["sales", "paginated", "idle"],
    queryFn: () => listSalesPaginated(orgId!, page, pageSize, filters),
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

export type { CollectionMode };
