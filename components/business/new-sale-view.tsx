"use client";

import { useRouter } from "next/navigation";

import { AddSaleForm } from "@/components/business/add-sale-form";
import { FormPageSkeleton } from "@/components/skeletons";
import { LoadState } from "@/components/ui/load-state";
import { useContacts } from "@/hooks/useContacts";
import { useProducts } from "@/hooks/useProducts";
import { useSales } from "@/hooks/useSales";
import { useAppToast } from "@/hooks/useAppToast";

export function NewSaleView() {
  const router = useRouter();
  const toast = useAppToast();
  const { createSaleWithItems, isCreating } = useSales();
  const contactList = useContacts();
  const productList = useProducts({ fresh: true });

  const customers = contactList.contacts.filter((c) => c.type === "customer" || c.type === "both");

  return (
    <LoadState
      loading={productList.isLoading || contactList.isLoading}
      error={productList.error ?? contactList.error}
      onRetry={() => {
        void productList.refetch();
        void contactList.refetch();
      }}
      skeleton={<FormPageSkeleton />}
    >
      <AddSaleForm
        products={productList.products}
        customers={customers}
        isSubmitting={isCreating}
        onCancel={() => router.push("/dashboard/business/sales")}
        onSubmit={async (payload) => {
          await createSaleWithItems(payload);
          toast.success("toast.saleSaved");
          router.push("/dashboard/business/sales");
        }}
      />
    </LoadState>
  );
}
