"use client";

import * as React from "react";

import { BarcodeField } from "@/components/business/barcode-field";
import {
  CheckLine,
  FormField,
  MoreFields,
  SheetForm,
  SideSheet,
} from "@/components/business/sheet-form";
import { UomSelect } from "@/components/business/uom-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadFailed } from "@/components/ui/load-state";
import { MoneyInput, moneyInputToNumber } from "@/components/ui/money-input";
import { PendingLabel } from "@/components/ui/pending-label";
import { SegmentedControl } from "@/components/ui/segmented";
import { NativeSelect } from "@/components/ui/select-native";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppToast } from "@/hooks/useAppToast";
import { useStockAdjustment, useStockMovements } from "@/hooks/useStockMovements";
import { useT } from "@/hooks/useTranslations";
import { useWhen } from "@/hooks/useWhen";
import { normalizeProductCode } from "@/lib/barcode/normalize";
import type { NewProduct, Product } from "@/lib/db/products";
import {
  STOCK_ADJUSTMENT_REASONS,
  type StockAdjustmentReason,
} from "@/lib/db/stock-movements";
import { formatMoneyDisplay } from "@/lib/format-money";
import { formatMoneyInputValue } from "@/lib/money";
import { suggestedSalePrice, TARGET_CONTRIBUTION_MARGIN } from "@/lib/pricing";
import { stockReasonLabels } from "@/lib/stock";
import type { UnitOfMeasure } from "@/lib/uom";
import { cn } from "@/lib/utils";

export type ProductFormValues = Omit<NewProduct, "user_id" | "organization_id">;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** With a product it edits it; without one it adds a new one. */
  product: Product | null;
  products: Product[];
  onCreate: (values: ProductFormValues) => Promise<void>;
  onUpdate: (product: Product, values: Partial<ProductFormValues>) => Promise<void>;
  onRemove: (product: Product) => void;
  isSubmitting?: boolean;
};

export function ProductSheet({ open, onOpenChange, product, ...rest }: Props) {
  const { t } = useT();
  const [shown, setShown] = React.useState<Product | null>(product);
  // Frozen while it slides away.
  if (open && product !== shown) setShown(product);

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      busy={rest.isSubmitting}
      title={shown ? shown.name : t("business.newProductTitle")}
    >
      <ProductForm
        key={shown?.id ?? "new"}
        product={shown}
        onClose={() => onOpenChange(false)}
        {...rest}
      />
    </SideSheet>
  );
}

function ProductForm({
  product,
  products,
  onCreate,
  onUpdate,
  onRemove,
  isSubmitting,
  onClose,
}: Omit<Props, "open" | "onOpenChange"> & { onClose: () => void }) {
  const { t, intlLocale, currency } = useT();
  const [name, setName] = React.useState(product?.name ?? "");
  const [sku, setSku] = React.useState(product?.sku ?? "");
  const [barcode, setBarcode] = React.useState(product?.barcode ?? "");
  const [salePrice, setSalePrice] = React.useState(product ? String(product.sale_price) : "");
  const [salePriceTouched, setSalePriceTouched] = React.useState(!!product);
  const [costPrice, setCostPrice] = React.useState(product ? String(product.cost_price) : "");
  const [stock, setStock] = React.useState("");
  const [minStock, setMinStock] = React.useState(product ? String(product.min_stock ?? 0) : "");
  const [unitOfMeasure, setUnitOfMeasure] = React.useState<UnitOfMeasure>(
    product?.unit_of_measure ?? "unit"
  );
  const [isActive, setIsActive] = React.useState(product?.is_active ?? true);

  const suggested = suggestedSalePrice(moneyInputToNumber(costPrice));
  const normalizedBarcode = normalizeProductCode(barcode);
  const barcodeDuplicate =
    normalizedBarcode.length > 0 &&
    products.some(
      (p) =>
        p.id !== product?.id &&
        p.barcode &&
        normalizeProductCode(p.barcode).toLowerCase() === normalizedBarcode.toLowerCase()
    );

  function handleCostChange(value: string) {
    setCostPrice(value);
    if (salePriceTouched) return;
    const next = suggestedSalePrice(moneyInputToNumber(value));
    setSalePrice(next > 0 ? formatMoneyInputValue(next) : "");
  }

  async function handleSubmit() {
    if (barcodeDuplicate) return;
    const cost = moneyInputToNumber(costPrice);
    let sale = moneyInputToNumber(salePrice);
    if (!product && sale === 0 && cost > 0) sale = suggestedSalePrice(cost);
    const values = {
      name: name.trim(),
      sku: sku.trim() || null,
      barcode: normalizedBarcode || null,
      sale_price: sale,
      cost_price: cost,
      min_stock: Number(minStock) || 0,
      unit_of_measure: unitOfMeasure,
      is_active: isActive,
    };
    try {
      if (product) await onUpdate(product, values);
      else await onCreate({ ...values, stock: Number(stock) || 0 });
      onClose();
    } catch {
      // Already told; the form stays open with what was typed.
    }
  }

  return (
    <SheetForm
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={t(product ? "business.saveChanges" : "business.saveProduct")}
      isSubmitting={isSubmitting}
      disabled={barcodeDuplicate}
      after={
        product ? (
          <>
            <StockSection product={product} />
            <Button
              type="button"
              variant="ghost"
              className="-ml-4 text-destructive hover:text-destructive"
              disabled={isSubmitting}
              onClick={() => onRemove(product)}
            >
              {t("business.removeProduct")}
            </Button>
          </>
        ) : null
      }
    >
      <FormField id="p-name" label={t("business.name")}>
        <Input
          id="p-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("business.namePlaceholder")}
          required
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="p-cost" label={t("business.costPrice")}>
          <MoneyInput
            id="p-cost"
            value={costPrice}
            onChange={handleCostChange}
            placeholder="0.00"
          />
        </FormField>
        <FormField id="p-sale" label={t("business.salePrice")}>
          <MoneyInput
            id="p-sale"
            value={salePrice}
            onChange={(value) => {
              setSalePriceTouched(true);
              setSalePrice(value);
            }}
            placeholder="0.00"
          />
        </FormField>
        {suggested > 0 ? (
          <p className="col-span-2 -mt-1 text-sm text-muted-foreground">
            {t("business.suggestedSalePriceHint", {
              percent: Math.round(TARGET_CONTRIBUTION_MARGIN * 100),
              amount: formatMoneyDisplay(suggested, { currency, locale: intlLocale }),
            })}
          </p>
        ) : null}
      </div>
      {!product ? (
        <FormField
          id="p-stock"
          label={t("business.stockOnHand")}
          hint={t("business.stockOnHandHint")}
        >
          <Input
            id="p-stock"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </FormField>
      ) : null}
      <FormField
        id="p-min"
        label={t("business.reorderAt")}
        hint={t("business.minStockAlertHint")}
      >
        <Input
          id="p-min"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          placeholder="0"
          value={minStock}
          onChange={(e) => setMinStock(e.target.value)}
        />
      </FormField>
      <BarcodeField
        id="p-barcode"
        value={barcode}
        onChange={setBarcode}
        duplicate={barcodeDuplicate}
      />
      <MoreFields label={t("business.productMore")}>
        <FormField id="p-uom" label={t("business.unitOfMeasure")}>
          <UomSelect id="p-uom" value={unitOfMeasure} onChange={setUnitOfMeasure} />
        </FormField>
        <FormField id="p-sku" label={t("business.sku")}>
          <Input
            id="p-sku"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder={t("business.optional")}
          />
        </FormField>
        <CheckLine checked={isActive} onChange={setIsActive}>
          {t("business.activeInPickers")}
        </CheckLine>
      </MoreFields>
    </SheetForm>
  );
}

/** How many there are, how to correct it, and what moved it. */
function StockSection({ product }: { product: Product }) {
  const { t } = useT();
  const toast = useAppToast();
  const when = useWhen();
  const { movements, isLoading, error, refetch } = useStockMovements(product.id);
  const { adjustStock, isAdjusting } = useStockAdjustment();
  const reasonLabels = React.useMemo(() => stockReasonLabels(t), [t]);

  const [direction, setDirection] = React.useState<"less" | "more">("less");
  const [qty, setQty] = React.useState("");
  const [reason, setReason] = React.useState<StockAdjustmentReason>("count_correction");
  const [notes, setNotes] = React.useState("");

  const current = Number(product.stock);
  const amount = Number(qty) || 0;
  const after = Math.round((current + (direction === "more" ? amount : -amount)) * 1000) / 1000;

  async function save() {
    if (amount <= 0) {
      toast.error("business.errorQtyPositive");
      return;
    }
    try {
      await adjustStock({
        product_id: product.id,
        quantity_delta: direction === "more" ? amount : -amount,
        reason,
        notes: notes.trim() || null,
      });
      toast.success("business.adjustmentSaved", { name: product.name, stock: after });
      setQty("");
      setNotes("");
    } catch (err) {
      toast.errorFrom(err);
    }
  }

  return (
    <section className="mt-7 space-y-4 border-t border-border pt-5">
      <div>
        <h3 className="text-lg font-medium">{t("business.adjustStock")}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
          {t("business.stockNow", { stock: current })}
        </p>
      </div>
      <SegmentedControl
        className="flex md:w-fit"
        label={t("business.adjustStock")}
        value={direction}
        onChange={setDirection}
        options={[
          { value: "less", label: t("business.adjustLess") },
          { value: "more", label: t("business.adjustMore") },
        ]}
      />
      <div className="grid grid-cols-[7rem_1fr] gap-3">
        <FormField id="p-adjust-qty" label={t("business.adjustmentQty")}>
          <Input
            id="p-adjust-qty"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </FormField>
        <FormField id="p-adjust-reason" label={t("business.adjustmentReason")}>
          <NativeSelect
            id="p-adjust-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as StockAdjustmentReason)}
          >
            {STOCK_ADJUSTMENT_REASONS.map((r) => (
              <option key={r} value={r}>
                {reasonLabels[r] ?? r}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <FormField id="p-adjust-notes" label={t("business.adjustmentNotes")}>
        <Input
          id="p-adjust-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("business.optional")}
        />
      </FormField>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isAdjusting || amount <= 0}
        onClick={() => void save()}
      >
        {isAdjusting ? (
          <PendingLabel label={t("common.saving")} />
        ) : amount > 0 ? (
          t("business.saveAdjustmentTo", { stock: after })
        ) : (
          t("business.saveAdjustment")
        )}
      </Button>

      <div className="pt-2">
        <h3 className="text-lg font-medium">{t("business.stockHistory")}</h3>
        {isLoading ? (
          <div className="mt-3 space-y-3">
            <Skeleton className="h-10" />
            <Skeleton index={1} className="h-10" />
          </div>
        ) : error ? (
          <LoadFailed className="mt-3" onRetry={() => void refetch()} />
        ) : movements.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{t("business.noStockMovements")}</p>
        ) : (
          <ul className="mt-1 divide-y divide-border">
            {movements.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{reasonLabels[m.reason] ?? m.reason}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {when(m.created_at)}
                    {m.notes ? ` · ${m.notes}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-right tabular-nums">
                  <span
                    className={cn(
                      "font-medium",
                      m.quantity_delta > 0 ? "text-success" : "text-foreground"
                    )}
                  >
                    {m.quantity_delta > 0 ? "+" : "−"}
                    {Math.abs(m.quantity_delta)}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {t("business.leftAfter", { stock: m.stock_after })}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
