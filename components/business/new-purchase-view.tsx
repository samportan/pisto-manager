"use client";

import { useRouter } from "next/navigation";

import { AddPurchaseForm } from "@/components/business/add-purchase-form";
import { FormPageSkeleton } from "@/components/skeletons";
import { LoadState } from "@/components/ui/load-state";
import { useContacts } from "@/hooks/useContacts";
import { useProducts } from "@/hooks/useProducts";
import { usePurchases } from "@/hooks/usePurchases";
import { useAppToast } from "@/hooks/useAppToast";

export function NewPurchaseView() {
  const router = useRouter();
  const toast = useAppToast();
  const { createPurchaseWithItems, findRepeated, isCreating } = usePurchases();
  const contactList = useContacts();
  const productList = useProducts({ fresh: true });

  const suppliers = contactList.contacts.filter((c) => c.type === "supplier" || c.type === "both");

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
      <AddPurchaseForm
        products={productList.products}
        suppliers={suppliers}
        isSubmitting={isCreating}
        findRepeated={findRepeated}
        onCancel={() => router.push("/dashboard/business/purchases")}
        onSubmit={async (payload) => {
          await createPurchaseWithItems(payload);
          toast.success("toast.purchaseSaved");
          router.push("/dashboard/business/purchases");
        }}
      />
    </LoadState>
  );
}
