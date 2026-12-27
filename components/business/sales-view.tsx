"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DataTable, PAGE_SIZE } from "@/components/business/data-table";
import { DetailTotal, Facts } from "@/components/business/detail";
import { DocumentLineRead } from "@/components/business/document-lines";
import { ExportExcelButton } from "@/components/business/export-excel-button";
import { ListFilterBar, type FilterChip } from "@/components/business/list-filter-bar";
import { ListPage } from "@/components/business/list-page";
import { SalePaymentSheet } from "@/components/business/payment-sheets";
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
import { useSaleItems } from "@/hooks/useSaleItems";
import { useSalePayments } from "@/hooks/useSalePayments";
import { salesKeys, useDeleteSale, useSalesPaginated } from "@/hooks/useSales";
import { useT } from "@/hooks/useTranslations";
import { useWhen } from "@/hooks/useWhen";
import {
  listSalesPaginated,
  type PaymentMethod,
  type PaymentStatus,
  type SaleWithMeta,
} from "@/lib/db/sales";
import {
  buildSalesWorkbookOnDemand,
  downloadWorkbook,
  todayFilename,
} from "@/lib/export/business-exports";
import { formatMoneyDisplay } from "@/lib/format-money";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "business.paymentCash",
  card: "business.paymentCard",
  transfer: "business.paymentTransfer",
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  paid: "business.paymentStatusPaid",
  partial: "business.paymentStatusPartial",
  credit: "business.paymentStatusCredit",
};

function SaleDetail({
  sale,
  customerName,
  onPay,
  onRemove,
}: {
  sale: SaleWithMeta;
  customerName: string;
  onPay: () => void;
  onRemove: () => void;
}) {
  const { t, intlLocale, currency } = useT();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const when = useWhen();
  const items = useSaleItems(sale.id);
  const { payments } = useSalePayments(sale.id);
  const due = Number(sale.balance_due);
  const surcharge = sale.payment_method === "card" ? Number(sale.card_surcharge_amount) : 0;

  return (
    <>
      <SheetBody>
        <DetailTotal
          amount={fmt(Number(sale.total))}
          status={due > 0 ? t("business.owesYou", { amount: fmt(due) }) : t("business.paidInFull")}
        >
          {customerName} · {when(sale.date)}
        </DetailTotal>

        <section>
          <h3 className="font-medium">{t("business.saleLinesTitle")}</h3>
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
              {(items.data ?? []).map((row) => (
                <DocumentLineRead
                  key={row.id}
                  name={row.products?.name ?? t("business.removedProduct")}
                  detail={`${row.quantity} × ${fmt(Number(row.unit_price))}`}
                  total={fmt(Number(row.line_total))}
                />
              ))}
            </ul>
          </LoadState>
        </section>

        <Facts
          items={[
            [t("business.paymentMethod"), t(METHOD_LABEL[sale.payment_method])],
            surcharge > 0 && [
              t("business.cardSurcharge"),
              sale.apply_card_surcharge
                ? fmt(surcharge)
                : `${fmt(surcharge)} · ${t("business.surchargeNotCharged")}`,
            ],
            due > 0 && [t("business.amountPaid"), fmt(Number(sale.amount_paid))],
            !!sale.notes && [t("business.notes"), sale.notes],
          ]}
        />

        {payments.length > 0 ? (
          <section>
            <h3 className="font-medium">{t("business.paymentHistory")}</h3>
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
          {t("business.removeSale")}
        </Button>
      </SheetBody>
      {due > 0 ? (
        <SheetActions>
          <Button type="button" size="lg" className="flex-1" onClick={onPay}>
            {t("business.recordPayment")}
          </Button>
        </SheetActions>
      ) : null}
    </>
  );
}

export function SalesView({
  switcher,
  customerFilter,
}: {
  switcher?: React.ReactNode;
  customerFilter?: string;
}) {
  const { t, intlLocale, currency } = useT();
  const router = useRouter();
  const toast = useAppToast();
  const when = useWhen();
  const queryClient = useQueryClient();
  const { deleteSale, isDeleting } = useDeleteSale();
  const { contacts } = useContacts();
  const { activeOrgId } = useActiveOrganization();
  const fmt = React.useCallback(
    (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );

  const [pageIndex, setPageIndex] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 250);
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [paymentFilter, setPaymentFilter] = React.useState<PaymentMethod | "all">("all");
  const [statusFilter, setStatusFilter] = React.useState<PaymentStatus | "all">("all");
  const [detail, setDetail] = React.useState<SaleWithMeta | null>(null);
  const [paying, setPaying] = React.useState<SaleWithMeta | null>(null);
  const [removing, setRemoving] = React.useState<SaleWithMeta | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const shownDetail = useLastValue(detail);
  const shownRemoving = useLastValue(removing);

  const filters = React.useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      paymentMethod: paymentFilter,
      paymentStatus: statusFilter,
      customerId: customerFilter,
    }),
    [debouncedSearch, dateFrom, dateTo, paymentFilter, statusFilter, customerFilter]
  );
  const { result, isLoading, isPageLoading, error, refetch } = useSalesPaginated(
    pageIndex + 1,
    PAGE_SIZE,
    filters
  );
  const data = React.useMemo(() => result?.data ?? [], [result]);

  const customerOf = React.useMemo(() => {
    const names = new Map(contacts.map((c) => [c.id, c.name]));
    return (id: string | null) =>
      id ? (names.get(id) ?? t("business.customer")) : t("business.walkIn");
  }, [contacts, t]);

  const statusOf = React.useCallback(
    (sale: SaleWithMeta) =>
      Number(sale.balance_due) > 0
        ? t("business.owesShort", { amount: fmt(Number(sale.balance_due)) })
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
  if (customerFilter) {
    chips.push({
      id: "customer",
      label: customerOf(customerFilter),
      onRemove: () => router.replace("/dashboard/business/sales"),
    });
  }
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
      label: t(STATUS_LABEL[statusFilter]),
      onRemove: () => narrowed(setStatusFilter)("all"),
    });
  }

  function clearFilters() {
    setDateFrom("");
    setDateTo("");
    setPaymentFilter("all");
    setStatusFilter("all");
    setPageIndex(0);
    if (customerFilter) router.replace("/dashboard/business/sales");
  }

  const columns = React.useMemo<ColumnDef<SaleWithMeta>[]>(
    () => [
      {
        accessorKey: "date",
        header: t("business.date"),
        cell: ({ row }) => (
          <span className="inline-block whitespace-nowrap text-muted-foreground first-letter:uppercase">{when(row.original.date)}</span>
        ),
      },
      {
        id: "items",
        header: t("business.sale"),
        cell: ({ row }) => (
          <span className="line-clamp-2 max-w-sm font-medium">{row.original.items_preview}</span>
        ),
      },
      {
        id: "customer",
        header: t("business.customer"),
        cell: ({ row }) => customerOf(row.original.customer_id),
      },
      {
        id: "method",
        header: t("business.paymentMethod"),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {t(METHOD_LABEL[row.original.payment_method])}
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
    [customerOf, fmt, statusOf, t, when]
  );

  const narrowing = chips.length > 0 || !!filters.search;

  return (
    <ListPage
      title={t("business.salesTitle")}
      switcher={switcher}
      // On a phone "Vender" is already in the middle of the menu.
      primary={{
        label: t("business.newSaleDoc"),
        href: "/dashboard/business/sell",
        desktopOnly: true,
      }}
      secondary={
        <ExportExcelButton
          isExporting={exporting}
          onExport={async () => {
            if (!activeOrgId) return;
            setExporting(true);
            try {
              const sheets = await buildSalesWorkbookOnDemand(activeOrgId, contacts, {
                sales: t("business.sheetSales"),
                saleLines: t("business.sheetSaleLines"),
              });
              downloadWorkbook(sheets, todayFilename("ventas"));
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
          placeholder: t("business.searchSales"),
        }}
        chips={chips}
        onClear={clearFilters}
        fields={[
          {
            id: "sale-from",
            label: t("business.filterDateFrom"),
            value: dateFrom,
            onChange: narrowed(setDateFrom),
          },
          {
            id: "sale-to",
            label: t("business.filterDateTo"),
            value: dateTo,
            onChange: narrowed(setDateTo),
          },
          {
            id: "sale-status",
            label: t("business.paymentStatus"),
            value: statusFilter,
            onChange: (v) => narrowed(setStatusFilter)(v as PaymentStatus | "all"),
            options: [
              { value: "all", label: t("business.paymentStatusAll") },
              { value: "credit", label: t("business.paymentStatusCredit") },
              { value: "partial", label: t("business.paymentStatusPartial") },
              { value: "paid", label: t("business.paymentStatusPaid") },
            ],
          },
          {
            id: "sale-method",
            label: t("business.paymentMethod"),
            value: paymentFilter,
            onChange: (v) => narrowed(setPaymentFilter)(v as PaymentMethod | "all"),
            options: [
              { value: "all", label: t("business.paymentAll") },
              { value: "cash", label: t("business.paymentCash") },
              { value: "card", label: t("business.paymentCard") },
              { value: "transfer", label: t("business.paymentTransfer") },
            ],
          },
        ]}
      />

      <DataTable
        data={data}
        columns={columns}
        getKey={(sale) => sale.id}
        onOpen={setDetail}
        renderRow={(sale) => ({
          title: sale.items_preview || customerOf(sale.customer_id),
          detail: `${when(sale.date)} · ${customerOf(sale.customer_id)}`,
          value: fmt(Number(sale.total)),
          valueDetail: statusOf(sale),
        })}
        isLoading={isLoading}
        isPageLoading={isPageLoading}
        error={error}
        onRetry={() => void refetch()}
        paging={{ pageIndex, total: result?.total ?? 0, onChange: setPageIndex }}
        empty={
          narrowing ? (
            <EmptyState
              title={t("business.noSalesMatch")}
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
              title={t("business.noSales")}
              body={t("business.noSalesHint")}
              action={
                <Button size="lg" render={<Link href="/dashboard/business/sell" />}>
                  {t("state.goSell")}
                </Button>
              }
            />
          )
        }
      />

      <SideSheet
        open={!!detail}
        onOpenChange={(o) => !o && setDetail(null)}
        title={t("business.saleDetailTitle")}
      >
        {shownDetail ? (
          <SaleDetail
            sale={shownDetail}
            customerName={customerOf(shownDetail.customer_id)}
            onPay={() => setPaying(shownDetail)}
            onRemove={() => setRemoving(shownDetail)}
          />
        ) : null}
      </SideSheet>

      <SalePaymentSheet
        sale={paying}
        onClose={() => setPaying(null)}
        onSaved={(sale) => {
          if (!activeOrgId) return;
          // The payment is saved: a failed refresh only leaves the old figure for a moment.
          void queryClient
            .fetchQuery({
              queryKey: salesKeys.paginated(activeOrgId, pageIndex + 1, PAGE_SIZE, filters),
              queryFn: () => listSalesPaginated(activeOrgId, pageIndex + 1, PAGE_SIZE, filters),
              staleTime: 0,
            })
            .then((fresh) => setDetail(fresh.data.find((s) => s.id === sale.id) ?? null))
            .catch(() => setDetail(null));
        }}
      />

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => {
          if (!o && !isDeleting) setRemoving(null);
        }}
        title={t("business.removeSaleTitle", {
          total: fmt(Number(shownRemoving?.total ?? 0)),
        })}
        description={t("business.removeSaleDescription")}
        confirmLabel={t("business.removeSale")}
        cancelLabel={t("business.keepSale")}
        pendingLabel={t("common.deleting")}
        variant="destructive"
        isPending={isDeleting}
        onConfirm={async () => {
          if (!removing) return;
          await deleteSale(removing.id);
          setDetail(null);
          toast.success("toast.saleDeleted");
        }}
        onError={(err) => {
          setRemoving(null);
          toast.errorFrom(err, "delete");
        }}
      />
    </ListPage>
  );
}
