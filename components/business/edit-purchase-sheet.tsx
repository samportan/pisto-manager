"use client";

import * as React from "react";
import { isoFromDatetimeLocal, toDatetimeLocalValue } from "@/components/business/add-sale-form";
import { ContactPicker } from "@/components/business/contact-picker";
import { Totals } from "@/components/business/detail";
import {
  DocumentLine,
  DocumentLineList,
  LineField,
  LineQty,
} from "@/components/business/document-lines";
import { ProductPicker } from "@/components/business/product-picker";
import {
  FormField,
  MoreFields,
  SheetBody,
  SheetForm,
  SideSheet,
} from "@/components/business/sheet-form";
import { Input } from "@/components/ui/input";
import { LoadState } from "@/components/ui/load-state";
import { MoneyInput, moneyInputToNumber } from "@/components/ui/money-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { usePurchaseItems } from "@/hooks/usePurchaseItems";
import {
  useReceivePurchase,
  useUpdatePendingPurchase,
  useUpdateReceivedPurchase,
} from "@/hooks/usePurchases";
import { useT } from "@/hooks/useTranslations";
import { useAppToast } from "@/hooks/useAppToast";
import type { Contact } from "@/lib/db/contacts";
import type { PurchaseItemRow } from "@/lib/db/purchase-items";
import type {
  PurchaseLineInput,
  PurchasePaymentMethod,
  PurchaseWithMeta,
} from "@/lib/db/purchases";
import type { Product } from "@/lib/db/products";
import { formatMoneyDisplay } from "@/lib/format-money";
import { formatMoneyInputValue, multiplyMoney, sumMoney } from "@/lib/money";
import { savedUnitCost } from "@/lib/purchase-packs";
import { UserMessage } from "@/lib/rpc-error-messages";
import { isDecimalUom, validateQuantity } from "@/lib/uom";

type EditLine = {
  key: string;
  product_id: string;
  quantity_ordered: string;
  quantity_received: string;
  unit_cost: string;
  /** Cost as bought, with every decimal; dropped once the owner types another. */
  exact_cost?: number;
};

type Props = {
  purchase: PurchaseWithMeta | null;
  products: Product[];
  suppliers: Contact[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

function linesFromItems(items: PurchaseItemRow[]): EditLine[] {
  return items.map((row) => ({
    key: row.id,
    exact_cost: savedUnitCost(row),
    product_id: row.product_id,
    quantity_ordered: String(row.quantity_ordered ?? row.quantity),
    quantity_received: String(row.quantity_received ?? row.quantity_ordered ?? row.quantity),
    unit_cost: formatMoneyInputValue(savedUnitCost(row)),
  }));
}

export function EditPurchaseSheet({
  purchase,
  products,
  suppliers,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const itemsQuery = usePurchaseItems(purchase?.id ?? null);
  const existingLines = itemsQuery.data;
  const { updatePendingPurchase, isUpdating: isUpdatingPending } = useUpdatePendingPurchase();
  const { updateReceivedPurchase, isUpdating: isUpdatingReceived } = useUpdateReceivedPurchase();

  const isPending = purchase?.receipt_status === "pending";
  const isSubmitting = isUpdatingPending || isUpdatingReceived;

  const [supplierId, setSupplierId] = React.useState("");
  const [dateLocal, setDateLocal] = React.useState("");
  const [expectedAtLocal, setExpectedAtLocal] = React.useState("");
  const [feesAmount, setFeesAmount] = React.useState("");
  const [feesNotes, setFeesNotes] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [lines, setLines] = React.useState<EditLine[]>([]);

  const productById = React.useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  React.useEffect(() => {
    if (!open || !purchase) return;
    setSupplierId(purchase.supplier_id ?? "");
    setDateLocal(toDatetimeLocalValue(new Date(purchase.date)));
    setExpectedAtLocal(
      purchase.expected_at ? toDatetimeLocalValue(new Date(purchase.expected_at)) : ""
    );
    setFeesAmount(
      Number(purchase.fees_amount) !== 0 ? formatMoneyInputValue(Number(purchase.fees_amount)) : ""
    );
    setFeesNotes(purchase.fees_notes ?? "");
    setNotes(purchase.notes ?? "");
  }, [open, purchase]);

  React.useEffect(() => {
    if (existingLines?.length) {
      setLines(linesFromItems(existingLines));
    }
  }, [existingLines]);

  function setLine(key: string, patch: Partial<EditLine>) {
    setLines((prev) => {
      if (patch.product_id) {
        const duplicate = prev.find(
          (row) => row.key !== key && row.product_id === patch.product_id
        );
        if (duplicate) {
          const current = prev.find((row) => row.key === key);
          const addOrdered = Number(current?.quantity_ordered) || 0;
          const addReceived = Number(current?.quantity_received) || 0;
          return prev
            .filter((row) => row.key !== key)
            .map((row) =>
              row.key === duplicate.key
                ? {
                    ...row,
                    quantity_ordered: String(
                      (Number(row.quantity_ordered) || 0) + addOrdered || 1
                    ),
                    quantity_received: String(
                      (Number(row.quantity_received) || 0) + addReceived || 1
                    ),
                  }
                : row
            );
        }
      }
      return prev.map((row) => (row.key === key ? { ...row, ...patch } : row));
    });
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        product_id: "",
        quantity_ordered: "1",
        quantity_received: "1",
        unit_cost: "",
      },
    ]);
  }

  function removeLine(key: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.key !== key)));
  }

  const subtotalPreview = React.useMemo(() => {
    const values: number[] = [];
    for (const row of lines) {
      if (!row.product_id) continue;
      const qty = isPending
        ? Number(row.quantity_ordered) || 0
        : Number(row.quantity_received) || 0;
      values.push(multiplyMoney(qty, row.exact_cost ?? moneyInputToNumber(row.unit_cost)));
    }
    return sumMoney(...values);
  }, [lines, isPending]);

  const feesPreview = moneyInputToNumber(feesAmount);
  const totalPreview = sumMoney(subtotalPreview, feesPreview);

  function buildItems(): PurchaseLineInput[] {
    const items: PurchaseLineInput[] = [];
    for (const row of lines) {
      if (!row.product_id) continue;
      const ordered = Number(row.quantity_ordered) || 0;
      const received = Number(row.quantity_received) || 0;
      const unit = row.exact_cost ?? moneyInputToNumber(row.unit_cost);
      const pr = productById.get(row.product_id);
      if (!pr) throw new UserMessage(t("business.errorPickProduct"));
      const qty = isPending ? ordered : received;
      if (!validateQuantity(qty, pr.unit_of_measure)) {
        throw new UserMessage(t("business.errorQtyInvalid"));
      }
      items.push({
        product_id: row.product_id,
        quantity_ordered: ordered,
        quantity_received: isPending ? null : received,
        unit_cost: unit,
        line_total: multiplyMoney(qty, unit),
      });
    }
    if (items.length === 0) throw new UserMessage(t("business.errorAddLine"));
    return items;
  }

  async function handleSubmit() {
    if (!purchase) return;
    if (!navigator.onLine) {
      toast.offline();
      return;
    }
    try {
      const items = buildItems();
      if (isPending) {
        await updatePendingPurchase({
          purchase_id: purchase.id,
          supplier_id: supplierId || null,
          date: isoFromDatetimeLocal(dateLocal),
          notes: notes.trim() || null,
          expected_at: expectedAtLocal ? new Date(expectedAtLocal).toISOString() : null,
          fees_amount: feesPreview,
          fees_notes: feesNotes.trim() || null,
          items,
        });
      } else {
        await updateReceivedPurchase({
          purchase_id: purchase.id,
          supplier_id: supplierId || null,
          date: isoFromDatetimeLocal(dateLocal),
          notes: notes.trim() || null,
          fees_amount: feesPreview,
          fees_notes: feesNotes.trim() || null,
          items,
        });
      }
      toast.success("toast.purchaseUpdated");
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.errorFrom(err, "save", { reviewHref: "/dashboard/business/purchases" });
    }
  }

  function qtyInputProps(productId: string) {
    const pr = productId ? productById.get(productId) : undefined;
    const decimal = pr ? isDecimalUom(pr.unit_of_measure) : false;
    return {
      type: "number" as const,
      inputMode: decimal ? ("decimal" as const) : ("numeric" as const),
      step: decimal ? "0.01" : "1",
      min: decimal ? "0.01" : "1",
    };
  }

  const pickerProducts = products.filter((p) => p.is_active);

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      busy={isSubmitting}
      wide
      title={t("business.editPurchase")}
    >
      <LoadState
        loading={itemsQuery.isLoading}
        error={existingLines ? null : itemsQuery.error}
        onRetry={() => void itemsQuery.refetch()}
        skeleton={
          <SheetBody>
            <Skeleton still className="h-24 rounded-xl" />
            <Skeleton still index={1} className="h-24 rounded-xl" />
            <Skeleton still index={2} className="h-11 rounded-lg" />
          </SheetBody>
        }
      >
          <SheetForm
            onSubmit={handleSubmit}
            onCancel={() => onOpenChange(false)}
            submitLabel={t("common.save")}
            isSubmitting={isSubmitting}
          >
            <FormField id="edit-supplier" label={t("business.supplier")}>
              <ContactPicker
                id="edit-supplier"
                contacts={suppliers}
                value={supplierId}
                onValueChange={setSupplierId}
                allowEmpty
                emptyLabel={t("business.noSupplier")}
                searchPlaceholder={t("business.searchSuppliers")}
                noMatchLabel={t("business.noSuppliersMatch")}
                className="h-11"
              />
            </FormField>

            <DocumentLineList addLabel={t("business.addLine")} onAdd={addLine}>
              {lines.map((row) => {
                const qtyProps = qtyInputProps(row.product_id);
                const pr = row.product_id ? productById.get(row.product_id) : undefined;
                const unit = pr ? t(`business.uomMany.${pr.unit_of_measure}`) : undefined;
                return (
                  <DocumentLine
                    key={row.key}
                    removeLabel={t("business.removeLine")}
                    removeDisabled={lines.length <= 1}
                    onRemove={() => removeLine(row.key)}
                    product={
                      <ProductPicker
                        products={pickerProducts}
                        value={row.product_id}
                        onValueChange={(id) => setLine(row.key, { product_id: id })}
                        className="h-11 w-full"
                      />
                    }
                  >
                    {isPending ? (
                      <LineField group label={t("business.qtyOrdered")}>
                        <LineQty
                          value={row.quantity_ordered}
                          onChange={(quantity_ordered) => setLine(row.key, { quantity_ordered })}
                          step={qtyProps.step}
                          min={qtyProps.min}
                          inputMode={qtyProps.inputMode}
                          suffix={unit}
                          decreaseLabel={`${t("business.qtyOrdered")} −`}
                          increaseLabel={`${t("business.qtyOrdered")} +`}
                        />
                      </LineField>
                    ) : (
                      <>
                        <LineField label={t("business.qtyOrdered")}>
                          <p className="flex h-11 items-center text-base tabular-nums text-muted-foreground">
                            {row.quantity_ordered}
                            {unit ? <span className="ml-2 text-sm">{unit}</span> : null}
                          </p>
                        </LineField>
                        <LineField group label={t("business.qtyReceived")}>
                          <LineQty
                            value={row.quantity_received}
                            onChange={(quantity_received) =>
                              setLine(row.key, { quantity_received })
                            }
                            step={qtyProps.step}
                            min={qtyProps.min}
                            inputMode={qtyProps.inputMode}
                            decreaseLabel={`${t("business.qtyReceived")} −`}
                            increaseLabel={`${t("business.qtyReceived")} +`}
                          />
                        </LineField>
                      </>
                    )}
                    <LineField label={t("business.unitCost")}>
                      <MoneyInput
                        className="h-11 text-base"
                        value={row.unit_cost}
                        onChange={(unit_cost) => setLine(row.key, { unit_cost, exact_cost: undefined })}
                      />
                    </LineField>
                  </DocumentLine>
                );
              })}
            </DocumentLineList>

            <MoreFields label={t("business.purchaseMore")}>
              <FormField id="edit-date" label={t("business.date")}>
                <Input
                  id="edit-date"
                  type="datetime-local"
                  value={dateLocal}
                  onChange={(e) => setDateLocal(e.target.value)}
                />
              </FormField>
              {isPending ? (
                <FormField id="edit-expected" label={t("business.expectedDelivery")}>
                  <Input
                    id="edit-expected"
                    type="datetime-local"
                    value={expectedAtLocal}
                    onChange={(e) => setExpectedAtLocal(e.target.value)}
                  />
                </FormField>
              ) : null}
              <FormField id="edit-fees" label={t("business.feesAmount")}>
                <MoneyInput id="edit-fees" value={feesAmount} onChange={setFeesAmount} />
              </FormField>
              <FormField id="edit-fees-notes" label={t("business.feesNotes")}>
                <Input
                  id="edit-fees-notes"
                  value={feesNotes}
                  onChange={(e) => setFeesNotes(e.target.value)}
                  placeholder={t("business.feesNotesPlaceholder")}
                />
              </FormField>
              <FormField id="edit-notes" label={t("business.notes")}>
                <Textarea
                  id="edit-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </FormField>
            </MoreFields>

            <Totals
              rows={[
                feesPreview !== 0 && [t("business.subtotal"), fmt(subtotalPreview)],
                feesPreview !== 0 && [t("business.feesAmount"), fmt(feesPreview)],
              ]}
              label={t("business.total")}
              total={fmt(totalPreview)}
            />
          </SheetForm>
      </LoadState>
    </SideSheet>
  );
}
