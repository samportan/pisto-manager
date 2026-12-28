"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { DataTable, PAGE_SIZE } from "@/components/business/data-table";
import { DetailTotal, Facts } from "@/components/business/detail";
import { DocumentLineRead } from "@/components/business/document-lines";
import { EditPurchaseSheet } from "@/components/business/edit-purchase-sheet";
import { ExportExcelButton } from "@/components/business/export-excel-button";
import { ListFilterBar, type FilterChip } from "@/components/business/list-filter-bar";
import { ListPage } from "@/components/business/list-page";
import { PurchasePaymentSheet } from "@/components/business/payment-sheets";
import { ReceivePurchaseSheet } from "@/components/business/receive-purchase-sheet";
import { SheetActions, SheetBody, SideSheet } from "@/components/business/sheet-form";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState, LoadState } from "@/components/ui/load-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAppToast } from "@/hooks/useAppToast";
import { useContacts } from "@/hooks/useContacts";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useLastValue } from "@/hooks/useLastValue";
import { useProducts } from "@/hooks/useProducts";
import { usePurchaseItems } from "@/hooks/usePurchaseItems";
import { usePurchasePayments } from "@/hooks/usePurchasePayments";
import { useDeletePurchase, usePurchasesPaginated } from "@/hooks/usePurchases";
import { useT } from "@/hooks/useTranslations";
import { useWhen } from "@/hooks/useWhen";
import type {
  PurchasePaymentMethod,
  PurchasePaymentStatus,
  PurchaseReceiptStatus,
  PurchaseWithMeta,
} from "@/lib/db/purchases";
import {
  buildPurchasesWorkbookOnDemand,
  downloadWorkbook,
  todayFilename,
} from "@/lib/export/business-exports";
import { formatMoneyDisplay, formatUnitCost } from "@/lib/format-money";
import { savedUnitCost } from "@/lib/purchase-packs";

const METHOD_LABEL: Record<PurchasePaymentMethod, string> = {
  cash: "business.paymentCash",
  transfer: "business.paymentTransfer",
  credit: "business.paymentCredit",
};

const PAYMENT_LABEL: Record<PurchasePaymentStatus, string> = {
  unpaid: "business.paymentStatusUnpaid",
  partial: "business.paymentStatusPartial",
  paid: "business.paymentStatusPaid",
  credit: "business.paymentStatusPurchaseCredit",
};

const RECEIPT_LABEL: Record<PurchaseReceiptStatus, string> = {
  pending: "business.receiptStatusPending",
  received: "business.receiptStatusReceived",
  cancelled: "business.receiptStatusCancelled",
};

/** Money only counts as owed once the goods arrived. */
function owed(p: PurchaseWithMeta): number {
  return p.receipt_status === "received" ? Number(p.balance_due) : 0;
}

function PurchaseDetail({
  purchase,
  supplierName,
  onEdit,
  onReceive,
  onPay,
  onRemove,
}: {
  purchase: PurchaseWithMeta;
  supplierName: string;
  onEdit: () => void;
  onReceive: () => void;
  onPay: () => void;
  onRemove: () => void;
}) {
  const { t, intlLocale, currency } = useT();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const when = useWhen();
  const items = usePurchaseItems(purchase.id);
  const { payments } = usePurchasePayments(purchase.id);
  const pending = purchase.receipt_status === "pending";
  const due = owed(purchase);
  const fees = Number(purchase.fees_amount);

  return (
    <>
      <SheetBody>
        <DetailTotal
          amount={fmt(Number(purchase.total))}
          status={
            purchase.receipt_status !== "received"
              ? t(RECEIPT_LABEL[purchase.receipt_status])
              : due > 0
                ? t("business.youOwe", { amount: fmt(due) })
                : t("business.paidInFull")
          }
        >
          {supplierName} · {when(purchase.date)}
        </DetailTotal>

        <section>
          <h3 className="font-medium">{t("business.purchaseItemsTitle")}</h3>
          <LoadState
            loading={items.isLoading}
            error={items.data ? null : items.error}
            onRetry={() => void items.refetch()}
            skeleton={
              <div className="space-y-3 pt-3">
                <Skeleton className="h-10" />
                <Skeleton index={1} className="h-10" />
              </div>
            }
          >
            <ul className="divide-y divide-border">
              {(items.data ?? []).map((row) => {
                const ordered = Number(row.quantity_ordered);
                const got = Number(row.quantity_received ?? row.quantity_ordered);
                const cost = formatUnitCost(savedUnitCost(row), { currency, locale: intlLocale });
                return (
                  <DocumentLineRead
                    key={row.id}
                    name={row.products?.name ?? t("business.removedProduct")}
                    detail={
                      !pending && ordered !== got
                        ? t("business.gotOfOrdered", { got, ordered, cost })
                        : `${pending ? ordered : got} × ${cost}`
                    }
                    total={fmt(Number(row.line_total))}
                  />
                );
              })}
            </ul>
          </LoadState>
        </section>

        <Facts
          items={[
            fees !== 0 && [
              t("business.feesAmount"),
              purchase.fees_notes ? `${fmt(fees)} · ${purchase.fees_notes}` : fmt(fees),
            ],
            !!purchase.expected_at &&
              pending && [
                t("business.expectedDelivery"),
                when(purchase.expected_at, { time: false }),
              ],
            !!purchase.received_at && [t("business.receivedDate"), when(purchase.received_at)],
            purchase.receipt_status === "received" && [
              t("business.paidWith"),
              t(METHOD_LABEL[purchase.payment_method]),
            ],
            due > 0 && [t("business.amountPaid"), fmt(Number(purchase.amount_paid))],
            !!purchase.notes && [t("business.notes"), purchase.notes],
          ]}
        />

        {payments.length > 0 ? (
          <section>
            <h3 className="font-medium">{t("business.supplierPaymentHistory")}</h3>
            <ul className="divide-y divide-border">
              {payments.map((p) => (
                <li key={p.id} className="flex items-baseline justify-between gap-4 py-3 text-sm">
                  <div>
                    <p>{when(p.date)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t(METHOD_LABEL[p.payment_method])}
                    </p>
                  </div>
                  <p className="text-base font-medium tabular-nums">{fmt(Number(p.amount))}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          className="-ml-4 text-destructive hover:text-destructive"
          onClick={onRemove}
        >
          {t("business.removePurchase")}
        </Button>
      </SheetBody>
      <SheetActions>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className={pending || due > 0 ? undefined : "flex-1"}
          onClick={onEdit}
        >
          {t("business.editPurchaseShort")}
        </Button>
        {pending ? (
          <Button type="button" size="lg" className="flex-1" onClick={onReceive}>
            {t("business.receivePurchase")}
          </Button>
        ) : due > 0 ? (
          <Button type="button" size="lg" className="flex-1" onClick={onPay}>
            {t("business.payNow")}
          </Button>
        ) : null}
      </SheetActions>
    </>
  );
}

export function PurchasesView() {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const when = useWhen();
  const { deletePurchase, isDeleting } = useDeletePurchase();
  const { contacts } = useContacts();
  const { products } = useProducts();
  const { activeOrgId } = useActiveOrganization();
  const fmt = React.useCallback(
    (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );
  const suppliers = contacts.filter((c) => c.type === "supplier" || c.type === "both");

  const [pageIndex, setPageIndex] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 250);
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [receiptFilter, setReceiptFilter] = React.useState<PurchaseReceiptStatus | "all">("all");
  const [paymentFilter, setPaymentFilter] = React.useState<PurchasePaymentMethod | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<PurchasePaymentStatus | "all">("all");
  const [detail, setDetail] = React.useState<PurchaseWithMeta | null>(null);
  const [editing, setEditing] = React.useState<PurchaseWithMeta | null>(null);
  const [receiving, setReceiving] = React.useState<PurchaseWithMeta | null>(null);
  const [paying, setPaying] = React.useState<PurchaseWithMeta | null>(null);
  const [removing, setRemoving] = React.useState<PurchaseWithMeta | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const shownDetail = useLastValue(detail);
  const shownRemoving = useLastValue(removing);

  const filters = React.useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      receiptStatus: receiptFilter,
      paymentMethod: paymentFilter,
      paymentStatus: statusFilter,
    }),
    [debouncedSearch, dateFrom, dateTo, receiptFilter, paymentFilter, statusFilter]
  );
  const { result, isLoading, isPageLoading, error, refetch } = usePurchasesPaginated(
    pageIndex + 1,
    PAGE_SIZE,
    filters
  );
  const data = React.useMemo(() => result?.data ?? [], [result]);

  const supplierOf = React.useMemo(() => {
    const names = new Map(contacts.map((c) => [c.id, c.name]));
    return (id: string | null) =>
      id ? (names.get(id) ?? t("business.supplier")) : t("business.noSupplier");
  }, [contacts, t]);

  const statusOf = React.useCallback(
    (p: PurchaseWithMeta) =>
      p.receipt_status !== "received"
        ? t(RECEIPT_LABEL[p.receipt_status])
        : owed(p) > 0
          ? t("business.youOweShort", { amount: fmt(owed(p)) })
          : null,
    [fmt, t]
  );

  /** Any change in what is asked goes back to the first page. */
  function narrowed<V>(set: (value: V) => void) {
    return (value: V) => {
      set(value);
      setPageIndex(0);
    };
  }

  const chips: FilterChip[] = [];
  if (dateFrom) {
    chips.push({
      id: "from",
      label: t("business.chipFrom", { date: when(`${dateFrom}T18:00:00Z`, { time: false }) }),
      onRemove: () => narrowed(setDateFrom)(""),
    });
  }
  if (dateTo) {
    chips.push({
      id: "to",
      label: t("business.chipTo", { date: when(`${dateTo}T18:00:00Z`, { time: false }) }),
      onRemove: () => narrowed(setDateTo)(""),
    });
  }
  if (receiptFilter !== "all") {
    chips.push({
      id: "receipt",
      label: t(RECEIPT_LABEL[receiptFilter]),
      onRemove: () => narrowed(setReceiptFilter)("all"),
    });
  }
  if (paymentFilter !== "all") {
    chips.push({
      id: "method",
      label: t(METHOD_LABEL[paymentFilter]),
      onRemove: () => narrowed(setPaymentFilter)("all"),
    });
  }
  if (statusFilter !== "all") {
    chips.push({
      id: "status",
      label: t(PAYMENT_LABEL[statusFilter]),
      onRemove: () => narrowed(setStatusFilter)("all"),
    });
  }

  function clearFilters() {
    setDateFrom("");
    setDateTo("");
    setReceiptFilter("all");
    setPaymentFilter("all");
    setStatusFilter("all");
    setPageIndex(0);
  }

  const columns = React.useMemo<ColumnDef<PurchaseWithMeta>[]>(
    () => [
      {
        accessorKey: "date",
        header: t("business.date"),
        cell: ({ row }) => (
          <span className="inline-block whitespace-nowrap text-muted-foreground first-letter:uppercase">{when(row.original.date)}</span>
        ),
      },
      {
        id: "supplier",
        header: t("business.supplier"),
        cell: ({ row }) => (
          <span className="font-medium">{supplierOf(row.original.supplier_id)}</span>
        ),
      },
      {
        id: "items",
        header: t("business.purchase"),
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-sm text-muted-foreground">
            {row.original.items_preview}
          </span>
        ),
      },
      {
        accessorKey: "total",
        header: t("business.total"),
        meta: { numeric: true },
        cell: ({ row }) => (
          <>
            <span className="text-sm font-medium">{fmt(Number(row.original.total))}</span>
            {statusOf(row.original) ? (
              <span className="block text-xs text-muted-foreground">{statusOf(row.original)}</span>
            ) : null}
          </>
        ),
      },
    ],
    [fmt, statusOf, supplierOf, t, when]
  );

  const narrowing = chips.length > 0 || !!filters.search;

  return (
    <ListPage
      title={t("business.purchasesTitle")}
      primary={{ label: t("business.newPurchase"), href: "/dashboard/business/purchases/new" }}
      secondary={
        <ExportExcelButton
          isExporting={exporting}
          onExport={async () => {
            if (!activeOrgId) return;
            setExporting(true);
            try {
              const sheets = await buildPurchasesWorkbookOnDemand(activeOrgId, contacts, {
                purchases: t("business.sheetPurchases"),
                purchaseLines: t("business.sheetPurchaseLines"),
              });
              downloadWorkbook(sheets, todayFilename("compras"));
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
          onChange: narrowed(setSearch),
          placeholder: t("business.searchPurchases"),
        }}
        chips={chips}
        onClear={clearFilters}
        fields={[
          {
            id: "purchase-from",
            label: t("business.filterDateFrom"),
            value: dateFrom,
            onChange: narrowed(setDateFrom),
          },
          {
            id: "purchase-to",
            label: t("business.filterDateTo"),
            value: dateTo,
            onChange: narrowed(setDateTo),
          },
          {
            id: "purchase-receipt",
            label: t("business.receiptStatus"),
            value: receiptFilter,
            onChange: (v) => narrowed(setReceiptFilter)(v as PurchaseReceiptStatus | "all"),
            options: [
              { value: "all", label: t("business.receiptStatusAll") },
              { value: "pending", label: t("business.receiptStatusPending") },
              { value: "received", label: t("business.receiptStatusReceived") },
            ],
          },
          {
            id: "purchase-status",
            label: t("business.paymentStatus"),
            value: statusFilter,
            onChange: (v) => narrowed(setStatusFilter)(v as PurchasePaymentStatus | "all"),
            options: [
              { value: "all", label: t("business.paymentStatusAll") },
              { value: "unpaid", label: t("business.paymentStatusUnpaid") },
              { value: "partial", label: t("business.paymentStatusPartial") },
              { value: "credit", label: t("business.paymentStatusPurchaseCredit") },
              { value: "paid", label: t("business.paymentStatusPaid") },
            ],
          },
          {
            id: "purchase-method",
            label: t("business.paidWith"),
            value: paymentFilter,
            onChange: (v) => narrowed(setPaymentFilter)(v as PurchasePaymentMethod | "all"),
            options: [
              { value: "all", label: t("business.paymentAll") },
              { value: "cash", label: t("business.paymentCash") },
              { value: "transfer", label: t("business.paymentTransfer") },
              { value: "credit", label: t("business.paymentCredit") },
            ],
          },
        ]}
      />

      <DataTable
        data={data}
        columns={columns}
        getKey={(p) => p.id}
        onOpen={setDetail}
        renderRow={(p) => ({
          title: supplierOf(p.supplier_id),
          detail: [when(p.date, { time: false }), p.items_preview].filter(Boolean).join(" · "),
          value: fmt(Number(p.total)),
          valueDetail: statusOf(p),
        })}
        isLoading={isLoading}
        isPageLoading={isPageLoading}
        error={error}
        onRetry={() => void refetch()}
        paging={{ pageIndex, total: result?.total ?? 0, onChange: setPageIndex }}
        empty={
          narrowing ? (
            <EmptyState
              title={t("business.noPurchasesMatch")}
              body={t("business.tryOtherSearch")}
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    clearFilters();
                  }}
                >
                  {t("business.seeAll")}
                </Button>
              }
            />
          ) : (
            <EmptyState
              title={t("business.noPurchases")}
              body={t("business.noPurchasesHint")}
            />
          )
        }
      />

      <SideSheet
        open={!!detail}
        onOpenChange={(o) => !o && setDetail(null)}
        title={t("business.purchaseDetailTitle")}
      >
        {shownDetail ? (
          <PurchaseDetail
            purchase={shownDetail}
            supplierName={supplierOf(shownDetail.supplier_id)}
            onEdit={() => {
              setEditing(shownDetail);
              setDetail(null);
            }}
            onReceive={() => {
              setReceiving(shownDetail);
              setDetail(null);
            }}
            onPay={() => {
              setPaying(shownDetail);
              setDetail(null);
            }}
            onRemove={() => setRemoving(shownDetail)}
          />
        ) : null}
      </SideSheet>

      <EditPurchaseSheet
        purchase={editing}
        products={products}
        suppliers={suppliers}
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
      />
      <ReceivePurchaseSheet
        purchase={receiving}
        products={products}
        open={!!receiving}
        onOpenChange={(o) => !o && setReceiving(null)}
      />
      <PurchasePaymentSheet purchase={paying} onClose={() => setPaying(null)} />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => {
          if (!o && !isDeleting) setRemoving(null);
        }}
        title={t("business.removePurchaseTitle", {
          total: fmt(Number(shownRemoving?.total ?? 0)),
        })}
        description={t(
          shownRemoving?.receipt_status === "received"
            ? "business.removePurchaseDescription"
            : "business.removeOrderDescription"
        )}
        confirmLabel={t("business.removePurchase")}
        cancelLabel={t("business.keepSale")}
        pendingLabel={t("common.deleting")}
        variant="destructive"
        isPending={isDeleting}
        onConfirm={async () => {
          if (!removing) return;
          await deletePurchase(removing.id);
          setDetail(null);
          toast.success("toast.purchaseDeleted");
        }}
        onError={(err) => {
          setRemoving(null);
          toast.errorFrom(err, "delete");
        }}
      />
    </ListPage>
  );
}
