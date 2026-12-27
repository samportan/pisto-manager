"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ScanBarcode } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { AssignBarcodesSheet } from "@/components/business/assign-barcodes-sheet";
import { DataTable } from "@/components/business/data-table";
import { ExportExcelButton } from "@/components/business/export-excel-button";
import { FilterToggle, ListFilterBar } from "@/components/business/list-filter-bar";
import { ListPage } from "@/components/business/list-page";
import { ProductSheet } from "@/components/business/product-sheet";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/load-state";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAppToast } from "@/hooks/useAppToast";
import { useProducts } from "@/hooks/useProducts";
import { useT } from "@/hooks/useTranslations";
import { normalizeProductCode } from "@/lib/barcode/normalize";
import type { Product } from "@/lib/db/products";
import {
  buildProductsWorkbook,
  downloadWorkbook,
  todayFilename,
} from "@/lib/export/business-exports";
import { formatMoneyDisplay } from "@/lib/format-money";
import { matchesSearch } from "@/lib/search";
import { isLowStock, isOutOfStock, stockReasonLabels, stockUrgency } from "@/lib/stock";
import { cn } from "@/lib/utils";

function hasBarcode(p: Product): boolean {
  return Boolean(normalizeProductCode(p.barcode ?? ""));
}

export function ProductsView({ switcher }: { switcher?: React.ReactNode }) {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const searchParams = useSearchParams();
  const { activeOrgId } = useActiveOrganization();
  const fmt = React.useCallback(
    (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );
  const {
    products,
    createProduct,
    updateProduct,
    deleteProduct,
    restoreProduct,
    isCreating,
    isUpdating,
    isLoading,
    error,
    refetch,
  } = useProducts({ fresh: true });

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [lowStockOnly, setLowStockOnly] = React.useState(
    () => searchParams.get("stock") === "low"
  );
  const [missingBarcodeOnly, setMissingBarcodeOnly] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  const editing = editingId ? (products.find((p) => p.id === editingId) ?? null) : null;
  const missingBarcodeCount = products.filter((p) => !hasBarcode(p)).length;
  const lowStockCount = products.filter(isLowStock).length;

  const data = React.useMemo(() => {
    const found = products.filter(
      (p) =>
        (!lowStockOnly || isLowStock(p)) &&
        (!missingBarcodeOnly || !hasBarcode(p)) &&
        matchesSearch(search, p.name, p.sku, p.barcode)
    );
    if (!lowStockOnly) return found;
    return found.sort(
      (a, b) => stockUrgency(a) - stockUrgency(b) || a.name.localeCompare(b.name)
    );
  }, [products, lowStockOnly, missingBarcodeOnly, search]);

  const stockWords = React.useCallback(
    (p: Product) =>
      isOutOfStock(p)
        ? t("business.outOfStock")
        : isLowStock(p)
          ? t("business.leftCount", { count: p.stock })
          : t("business.sellStock", { stock: p.stock }),
    [t]
  );

  const columns = React.useMemo<ColumnDef<Product>[]>(
    () => [
      {
        accessorKey: "name",
        header: t("business.product"),
        cell: ({ row }) => (
          <>
            <span className="font-medium">{row.original.name}</span>
            {!row.original.is_active ? (
              <span className="block text-xs text-muted-foreground">{t("business.inactive")}</span>
            ) : null}
          </>
        ),
      },
      {
        accessorKey: "barcode",
        header: t("business.barcode"),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.barcode || t("business.filterMissingBarcode")}
          </span>
        ),
      },
      {
        id: "cost_price",
        accessorFn: (p) => Number(p.cost_price),
        header: t("business.cost"),
        meta: { numeric: true },
        cell: ({ row }) => (
          <span className="text-muted-foreground">{fmt(Number(row.original.cost_price))}</span>
        ),
      },
      {
        id: "sale_price",
        accessorFn: (p) => Number(p.sale_price),
        header: t("business.price"),
        meta: { numeric: true },
        cell: ({ row }) => (
          <span className="text-sm font-medium">{fmt(Number(row.original.sale_price))}</span>
        ),
      },
      {
        id: "stock",
        accessorFn: (p) => Number(p.stock),
        header: t("business.stock"),
        meta: { numeric: true },
        cell: ({ row }) => (
          <span
            className={cn(
              isLowStock(row.original) && "font-medium",
              isOutOfStock(row.original) && "text-destructive"
            )}
          >
            {stockWords(row.original)}
          </span>
        ),
      },
    ],
    [fmt, stockWords, t]
  );

  function remove(product: Product) {
    void (async () => {
      setSheetOpen(false);
      try {
        await deleteProduct(product.id);
        toast.undo(
          "toast.productDeleted",
          () => {
            restoreProduct(product.id).then(
              () => toast.success("toast.restored"),
              (err) => toast.errorFrom(err)
            );
          },
          { name: product.name }
        );
      } catch (err) {
        toast.errorFrom(err, "delete");
      }
    })();
  }

  function openNew() {
    setEditingId(null);
    setSheetOpen(true);
  }

  return (
    <ListPage
      title={t("business.productsTitle")}
      switcher={switcher}
      primary={{ label: t("business.newProduct"), onClick: openNew }}
      secondary={
        <ExportExcelButton
          isExporting={exporting}
          onExport={async () => {
            if (!activeOrgId) return;
            setExporting(true);
            try {
              const sheets = await buildProductsWorkbook(
                products,
                activeOrgId,
                {
                  products: t("business.sheetProducts"),
                  adjustments: t("business.sheetAdjustments"),
                },
                stockReasonLabels(t)
              );
              downloadWorkbook(sheets, todayFilename("productos"));
            } finally {
              setExporting(false);
            }
          }}
        />
      }
    >
      <ListFilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("business.searchProducts"),
        }}
      />
      {lowStockCount > 0 || missingBarcodeCount > 0 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {lowStockCount > 0 || lowStockOnly ? (
            <FilterToggle pressed={lowStockOnly} onChange={setLowStockOnly}>
              {t("business.filterLowStock", { count: lowStockCount })}
            </FilterToggle>
          ) : null}
          {missingBarcodeCount > 0 || missingBarcodeOnly ? (
            <FilterToggle pressed={missingBarcodeOnly} onChange={setMissingBarcodeOnly}>
              {t("business.filterMissingBarcodeCount", { count: missingBarcodeCount })}
            </FilterToggle>
          ) : null}
          {missingBarcodeOnly && missingBarcodeCount > 0 ? (
            <Button type="button" variant="outline" onClick={() => setAssignOpen(true)}>
              <ScanBarcode aria-hidden />
              {t("business.assignBarcodes")}
            </Button>
          ) : null}
        </div>
      ) : null}

      <DataTable
        data={data}
        columns={columns}
        getKey={(p) => p.id}
        onOpen={(p) => {
          setEditingId(p.id);
          setSheetOpen(true);
        }}
        renderRow={(p) => ({
          title: p.name,
          detail: [
            !p.is_active && t("business.inactive"),
            missingBarcodeOnly ? null : p.barcode ? null : t("business.filterMissingBarcode"),
          ]
            .filter(Boolean)
            .join(" · "),
          value: fmt(Number(p.sale_price)),
          valueDetail: (
            <span
              className={cn(
                isLowStock(p) && "font-medium text-foreground",
                isOutOfStock(p) && "text-destructive"
              )}
            >
              {stockWords(p)}
            </span>
          ),
        })}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={
          products.length === 0 ? (
            <EmptyState title={t("business.noProducts")} body={t("business.noProductsHint")} />
          ) : (
            <EmptyState
              title={
                search
                  ? t("business.noProductsMatch")
                  : t(lowStockOnly ? "business.lowStockEmpty" : "business.missingBarcodeEmpty")
              }
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setLowStockOnly(false);
                    setMissingBarcodeOnly(false);
                  }}
                >
                  {t("business.seeAll")}
                </Button>
              }
            />
          )
        }
      />

      <ProductSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        product={editing}
        products={products}
        isSubmitting={isCreating || isUpdating}
        onCreate={async (values) => {
          try {
            await createProduct(values);
            toast.success("toast.productSaved", { name: values.name });
          } catch (err) {
            toast.errorFrom(err);
            throw err;
          }
        }}
        onUpdate={async (product, values) => {
          try {
            await updateProduct({ id: product.id, patch: values });
            toast.success("toast.productUpdated");
          } catch (err) {
            toast.errorFrom(err);
            throw err;
          }
        }}
        onRemove={remove}
      />

      <AssignBarcodesSheet
        open={assignOpen}
        onOpenChange={setAssignOpen}
        products={products}
        isAssigning={isUpdating}
        onAssign={async (productId, barcode) => {
          await updateProduct({ id: productId, patch: { barcode } });
        }}
      />
    </ListPage>
  );
}
