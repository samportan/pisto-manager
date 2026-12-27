"use client";

import * as React from "react";
import { ScanBarcode } from "lucide-react";

import { isoFromDatetimeLocal, toDatetimeLocalValue } from "@/components/business/add-sale-form";
import type { PurchaseCollectionMode } from "@/components/business/add-purchase-form";
import { BarcodeScannerSheet } from "@/components/business/barcode-scanner-sheet";
import { Totals } from "@/components/business/detail";
import {
  DocumentLine,
  LineField,
  LineQty,
  ScanNotice,
} from "@/components/business/document-lines";
import {
  FormField,
  MoreFields,
  SheetBody,
  SheetForm,
  SideSheet,
} from "@/components/business/sheet-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadState } from "@/components/ui/load-state";
import { MoneyInput, moneyInputToNumber } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented";
import { NativeSelect } from "@/components/ui/select-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useHardwareBarcodeScan } from "@/hooks/useHardwareBarcodeScan";
import { usePurchaseItems } from "@/hooks/usePurchaseItems";
import { useReceivePurchase } from "@/hooks/usePurchases";
import { useScanFeedback } from "@/hooks/useScanFeedback";
import { useT } from "@/hooks/useTranslations";
import { useAppToast } from "@/hooks/useAppToast";
import {
  applyScanToReceiveLines,
  resetReceiveQuantitiesToZero,
} from "@/lib/barcode/apply-scan-to-receive";
import type { PurchaseItemRow } from "@/lib/db/purchase-items";
import type { PurchaseLineInput, PurchasePaymentMethod, PurchaseWithMeta } from "@/lib/db/purchases";
import { formatMoneyDisplay } from "@/lib/format-money";
import { formatMoneyInputValue, multiplyMoney, sumMoney } from "@/lib/money";
import { savedUnitCost } from "@/lib/purchase-packs";
import { findProductByCode } from "@/lib/product-search";
import { isDecimalUom, validateQuantity } from "@/lib/uom";
import type { Product } from "@/lib/db/products";
import { UserMessage } from "@/lib/rpc-error-messages";

type ReceiveLine = {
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
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

function linesFromItems(items: PurchaseItemRow[]): ReceiveLine[] {
  return items.map((row) => ({
    key: row.id,
    exact_cost: savedUnitCost(row),
    product_id: row.product_id,
    quantity_ordered: String(row.quantity_ordered ?? row.quantity),
    quantity_received: String(row.quantity_ordered ?? row.quantity),
    unit_cost: formatMoneyInputValue(savedUnitCost(row)),
  }));
}

export function ReceivePurchaseSheet({
  purchase,
  products,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const { feedback: scanFeedback, showSuccess, showError } = useScanFeedback();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const itemsQuery = usePurchaseItems(purchase?.id ?? null);
  const existingLines = itemsQuery.data;
  const { receivePurchase, isReceiving } = useReceivePurchase();

  const [paymentMethod, setPaymentMethod] = React.useState<PurchasePaymentMethod>("cash");
  const [collectionMode, setCollectionMode] = React.useState<PurchaseCollectionMode>("full");
  const [partialAmount, setPartialAmount] = React.useState("");
  const [dateLocal, setDateLocal] = React.useState(() => toDatetimeLocalValue(new Date()));
  const [feesAmount, setFeesAmount] = React.useState("");
  const [feesNotes, setFeesNotes] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [lines, setLines] = React.useState<ReceiveLine[]>([]);
  const [countingMode, setCountingMode] = React.useState(false);
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [lastScannedKey, setLastScannedKey] = React.useState<string | null>(null);
  const linesRef = React.useRef(lines);
  linesRef.current = lines;
  const countingModeRef = React.useRef(countingMode);
  countingModeRef.current = countingMode;

  const productById = React.useMemo(() => {
    const m = new Map<string, Product>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  React.useEffect(() => {
    if (!open || !purchase) return;
    setPaymentMethod("cash");
    setCollectionMode("full");
    setPartialAmount("");
    setDateLocal(toDatetimeLocalValue(new Date()));
    setFeesAmount(
      Number(purchase.fees_amount) !== 0 ? formatMoneyInputValue(Number(purchase.fees_amount)) : ""
    );
    setFeesNotes(purchase.fees_notes ?? "");
    setNotes(purchase.notes ?? "");
    setCountingMode(false);
    setScannerOpen(false);
    setLastScannedKey(null);
  }, [open, purchase]);

  React.useEffect(() => {
    if (existingLines?.length) {
      setLines(linesFromItems(existingLines));
    }
  }, [existingLines]);

  const handleBarcodeScan = React.useCallback(
    (code: string) => {
      if (!countingModeRef.current) return;
      const product = findProductByCode(products, code);
      const result = applyScanToReceiveLines(linesRef.current, product);
      if (!result.ok) {
        showError({
          title: t(
            result.reason === "not_on_order"
              ? "business.scanNotOnOrder"
              : "business.scanProductNotFound"
          ),
        });
        return;
      }
      const matched = result.lines.find((row) => row.product_id === result.product.id);
      setLines(result.lines as ReceiveLine[]);
      if (matched) setLastScannedKey(matched.key);
      const qty = matched?.quantity_received ?? "1";
      showSuccess({
        title: result.product.name,
        subtitle: result.overReceived
          ? t("business.scanOverReceived", { name: result.product.name })
          : t("business.scanIncrementedSubtitle", { qty }),
      });
    },
    [products, showError, showSuccess, t]
  );

  useHardwareBarcodeScan({
    enabled: open && countingMode && !scannerOpen && !isReceiving,
    onScan: handleBarcodeScan,
  });

  function startCounting() {
    setCountingMode(true);
    setLines((prev) => resetReceiveQuantitiesToZero(prev) as ReceiveLine[]);
    setLastScannedKey(null);
  }

  function stopCounting() {
    setCountingMode(false);
    setScannerOpen(false);
  }

  function setLine(key: string, patch: Partial<ReceiveLine>) {
    setLines((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  const subtotalPreview = React.useMemo(() => {
    const values: number[] = [];
    for (const row of lines) {
      if (!row.product_id) continue;
      const qty = Number(row.quantity_received) || 0;
      values.push(multiplyMoney(qty, row.exact_cost ?? moneyInputToNumber(row.unit_cost)));
    }
    return sumMoney(...values);
  }, [lines]);

  const feesPreview = moneyInputToNumber(feesAmount);
  const totalPreview = sumMoney(subtotalPreview, feesPreview);

  function resolveAmountPaid(): number | null {
    if (collectionMode === "full") return totalPreview;
    if (collectionMode === "partial") return moneyInputToNumber(partialAmount);
    return 0;
  }

  function buildItems(): PurchaseLineInput[] {
    const items: PurchaseLineInput[] = [];
    for (const row of lines) {
      if (!row.product_id) continue;
      const ordered = Number(row.quantity_ordered) || 0;
      const received = Number(row.quantity_received) || 0;
      const unit = row.exact_cost ?? moneyInputToNumber(row.unit_cost);
      const pr = productById.get(row.product_id);
      if (!pr) throw new UserMessage(t("business.errorPickProduct"));
      if (!validateQuantity(received, pr.unit_of_measure)) {
        throw new UserMessage(t("business.errorQtyInvalid"));
      }
      items.push({
        product_id: row.product_id,
        quantity_ordered: ordered,
        quantity_received: received,
        unit_cost: unit,
        line_total: multiplyMoney(received, unit),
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
      if (collectionMode === "partial") {
        const paid = moneyInputToNumber(partialAmount);
        if (paid <= 0 || paid > totalPreview) {
          throw new UserMessage(t("business.errorPaymentAmount"));
        }
      }
      if (collectionMode !== "full" && !purchase.supplier_id) {
        throw new UserMessage(t("business.supplierRequiredForCredit"));
      }

      const items = buildItems();
      await receivePurchase({
        purchase_id: purchase.id,
        date: isoFromDatetimeLocal(dateLocal),
        notes: notes.trim() || null,
        payment_method: paymentMethod,
        amount_paid: resolveAmountPaid(),
        fees_amount: feesPreview,
        fees_notes: feesNotes.trim() || null,
        items,
      });
      toast.success("toast.purchaseReceived");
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

  return (
    <>
      <SideSheet
        open={open}
        onOpenChange={onOpenChange}
        busy={isReceiving}
        wide
        title={t("business.receivePurchase")}
        description={t("business.receivePurchaseDescription")}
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
            submitLabel={t("business.confirmReceive")}
            isSubmitting={isReceiving}
          >
            <div className="space-y-3">
              <h3 className="font-medium">{t("business.receiveCheckTitle")}</h3>
              <div className="flex flex-wrap gap-2">
                {countingMode ? (
                  <>
                    <Button type="button" variant="outline" onClick={() => setScannerOpen(true)}>
                      <ScanBarcode aria-hidden />
                      {t("business.scanBarcode")}
                    </Button>
                    <Button type="button" variant="ghost" onClick={stopCounting}>
                      {t("business.stopCounting")}
                    </Button>
                  </>
                ) : (
                  <Button type="button" variant="outline" onClick={startCounting}>
                    <ScanBarcode aria-hidden />
                    {t("business.countWithScanner")}
                  </Button>
                )}
              </div>
              {countingMode ? (
                <p className="text-sm text-muted-foreground">{t("business.countingHint")}</p>
              ) : null}
              {scannerOpen ? null : <ScanNotice feedback={scanFeedback} />}
              <ul className="divide-y divide-border">
                {lines.map((row) => {
                  const qtyProps = qtyInputProps(row.product_id);
                  return (
                    <DocumentLine
                      key={row.key}
                      highlighted={lastScannedKey === row.key}
                      product={
                        <>
                          <p className="font-medium [overflow-wrap:anywhere]">
                            {productById.get(row.product_id)?.name ??
                              t("business.removedProduct")}
                          </p>
                          <p className="text-sm text-muted-foreground tabular-nums">
                            {t("business.youOrdered", { qty: row.quantity_ordered })}
                          </p>
                        </>
                      }
                    >
                      <LineField group label={t("business.qtyReceived")}>
                        <LineQty
                          value={row.quantity_received}
                          onChange={(quantity_received) =>
                            setLine(row.key, { quantity_received })
                          }
                          step={qtyProps.step}
                          min={qtyProps.min}
                          inputMode={qtyProps.inputMode}
                          inputLabel={t("business.qtyReceived")}
                          decreaseLabel={`${t("business.qtyReceived")} −`}
                          increaseLabel={`${t("business.qtyReceived")} +`}
                        />
                      </LineField>
                      <LineField label={t("business.costEach")}>
                        <MoneyInput
                          value={row.unit_cost}
                          onChange={(unit_cost) =>
                            setLine(row.key, { unit_cost, exact_cost: undefined })
                          }
                        />
                      </LineField>
                    </DocumentLine>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">{t("business.paymentMode")}</p>
              <SegmentedControl
                className="flex md:w-fit"
                label={t("business.paymentMode")}
                value={collectionMode}
                onChange={setCollectionMode}
                options={[
                  { value: "full", label: t("business.purchasePaidFull") },
                  { value: "partial", label: t("business.purchasePaidPartial") },
                  { value: "credit", label: t("business.purchasePaidNothing") },
                ]}
              />
              {collectionMode !== "full" && !purchase?.supplier_id ? (
                <p className="text-sm font-medium">{t("business.supplierRequiredForCredit")}</p>
              ) : null}
            </div>
            {collectionMode === "partial" ? (
              <FormField id="receive-partial" label={t("business.amountPaidToday")}>
                <MoneyInput
                  id="receive-partial"
                  value={partialAmount}
                  onChange={setPartialAmount}
                />
              </FormField>
            ) : null}
            <FormField id="receive-payment-method" label={t("business.supplierPaymentMethod")}>
              <NativeSelect
                id="receive-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PurchasePaymentMethod)}
              >
                <option value="cash">{t("business.paymentCash")}</option>
                <option value="transfer">{t("business.paymentTransfer")}</option>
                <option value="credit">{t("business.paymentCredit")}</option>
              </NativeSelect>
            </FormField>

            <MoreFields label={t("business.purchaseMore")}>
              <FormField id="receive-date" label={t("business.receivedDate")}>
                <Input
                  id="receive-date"
                  type="datetime-local"
                  value={dateLocal}
                  onChange={(e) => setDateLocal(e.target.value)}
                />
              </FormField>
              <FormField id="receive-fees" label={t("business.feesAmount")}>
                <MoneyInput id="receive-fees" value={feesAmount} onChange={setFeesAmount} />
              </FormField>
              <FormField id="receive-fees-notes" label={t("business.feesNotes")}>
                <Input
                  id="receive-fees-notes"
                  value={feesNotes}
                  onChange={(e) => setFeesNotes(e.target.value)}
                  placeholder={t("business.feesNotesPlaceholder")}
                />
              </FormField>
              <FormField id="receive-notes" label={t("business.notes")}>
                <Textarea
                  id="receive-notes"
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
      <BarcodeScannerSheet
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onScan={handleBarcodeScan}
        continuous
        layout="dock"
        feedback={scanFeedback}
      />
    </>
  );
}
