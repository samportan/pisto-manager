"use client";

import { LineField, LineQty } from "@/components/business/document-lines";
import { Input } from "@/components/ui/input";
import { MoneyInput, moneyInputToNumber } from "@/components/ui/money-input";
import { useT } from "@/hooks/useTranslations";
import type { Product } from "@/lib/db/products";
import { formatMoneyInputValue } from "@/lib/money";
import { packQuantity, rememberedPack, unitCostFromTotal } from "@/lib/purchase-packs";
import { isDecimalUom } from "@/lib/uom";
import { cn } from "@/lib/utils";

type LineValues = {
  /** Units, or boxes when `pack` is set. */
  quantity: string;
  /** Cost of one unit, or of one box when `pack` is set. */
  unit_cost: string;
  /** What each box brings; null when bought loose. */
  pack: string | null;
};

export type PurchaseLine = LineValues & {
  key: string;
  product_id: string;
  /** What was typed in the other mode, so switching back and forth loses nothing. */
  other?: LineValues;
};

export function emptyPurchaseLine(): PurchaseLine {
  return { key: crypto.randomUUID(), product_id: "", quantity: "1", unit_cost: "", pack: null };
}

function looseCost(product: Product) {
  return product.cost_price > 0 ? formatMoneyInputValue(product.cost_price) : "";
}

/** Fills a line for a product just picked: by the box if that is how it was bought last time. */
export function fillPurchaseLine(row: PurchaseLine, product: Product): PurchaseLine {
  const pack = rememberedPack(product.id);
  const byBox = !!pack?.byBox;
  return {
    key: row.key,
    product_id: product.id,
    quantity: row.quantity,
    unit_cost: byBox ? pack.cost : looseCost(product),
    pack: byBox ? pack.units : null,
  };
}

function switchMode(row: PurchaseLine, product: Product): PurchaseLine {
  const { quantity, unit_cost, pack } = row;
  const remembered = rememberedPack(product.id);
  const next: LineValues =
    row.other ??
    (pack === null
      ? { quantity: "1", unit_cost: remembered?.cost ?? "", pack: remembered?.units ?? "" }
      : { quantity: "1", unit_cost: looseCost(product), pack: null });
  return { ...row, ...next, other: { quantity, unit_cost, pack } };
}

export const packInputId = (key: string) => `pack-${key}`;

export function PurchaseLineFields({
  row,
  product,
  qtyLabel,
  missingPack,
  onChange,
}: {
  row: PurchaseLine;
  product?: Product;
  qtyLabel: string;
  /** The owner tried to save without saying what each box brings. */
  missingPack?: boolean;
  onChange: (row: PurchaseLine) => void;
}) {
  const { t, intlLocale, currency } = useT();
  const byBox = row.pack !== null;
  const decimal = product ? isDecimalUom(product.unit_of_measure) : false;
  const many = product ? t(`business.uomMany.${product.unit_of_measure}`) : "";

  const units = row.pack !== null ? packQuantity(row.quantity, row.pack) : null;
  const boxCost = moneyInputToNumber(row.unit_cost);
  const each = units && row.pack ? unitCostFromTotal(boxCost, Number(row.pack)) : 0;
  const eachText = new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  }).format(each);

  return (
    <div className="w-full space-y-3">
      {product ? (
        <div className="grid grid-cols-[2fr_3fr] gap-1 rounded-lg bg-muted p-1 md:max-w-sm">
          {[false, true].map((box) => (
            <button
              key={String(box)}
              type="button"
              aria-pressed={byBox === box}
              onClick={() => byBox !== box && onChange(switchMode(row, product))}
              className={cn(
                "h-11 rounded-md px-2 text-sm font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring",
                byBox === box && "bg-card text-foreground shadow-sm ring-1 ring-foreground/60"
              )}
            >
              {t(box ? "business.buyByBox" : "business.buyLoose")}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <LineField group label={byBox ? t("business.boxCount") : qtyLabel}>
          <LineQty
            value={row.quantity}
            onChange={(quantity) => onChange({ ...row, quantity })}
            step={!byBox && decimal ? "0.01" : "1"}
            min={!byBox && decimal ? "0.01" : "1"}
            inputMode={!byBox && decimal ? "decimal" : "numeric"}
            suffix={!byBox && product ? t(`business.uom.${product.unit_of_measure}`) : undefined}
            inputLabel={byBox ? t("business.boxCount") : qtyLabel}
            decreaseLabel={`${byBox ? t("business.boxCount") : qtyLabel} −`}
            increaseLabel={`${byBox ? t("business.boxCount") : qtyLabel} +`}
          />
        </LineField>
        {row.pack !== null ? (
          <div className="grid grid-cols-2 gap-3 md:flex-1">
            <LineField label={t("business.unitsPerBox", { unit: many.charAt(0).toUpperCase() + many.slice(1) })}>
              <Input
                id={packInputId(row.key)}
                inputMode={decimal ? "decimal" : "numeric"}
                aria-invalid={missingPack || undefined}
                className="h-11 text-base tabular-nums"
                value={row.pack}
                onChange={(e) =>
                  onChange({ ...row, pack: e.target.value.replace(",", ".").replace(/[^\d.]/g, "") })
                }
              />
            </LineField>
            <LineField label={t("business.boxCost")}>
              <MoneyInput
                className="h-11 text-base"
                value={row.unit_cost}
                onChange={(unit_cost) => onChange({ ...row, unit_cost })}
              />
            </LineField>
          </div>
        ) : (
          <LineField label={t("business.costEach")}>
            <MoneyInput
              className="h-11 text-base"
              value={row.unit_cost}
              onChange={(unit_cost) => onChange({ ...row, unit_cost })}
            />
          </LineField>
        )}
      </div>

      {byBox ? (
        <p
          className={cn(
            "text-sm tabular-nums",
            units ? "font-medium" : missingPack ? "font-medium text-destructive" : "text-muted-foreground"
          )}
          aria-live="polite"
        >
          {units
            ? t("business.boxResult", { qty: units, unit: many, cost: eachText })
            : t("business.boxResultMissing")}
        </p>
      ) : null}
    </div>
  );
}
