"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useSearchParams } from "next/navigation";

import { DataTable } from "@/components/business/data-table";
import { ExpenseSheet } from "@/components/business/expense-sheet";
import { ExportExcelButton } from "@/components/business/export-excel-button";
import { ListFilterBar } from "@/components/business/list-filter-bar";
import { ListPage } from "@/components/business/list-page";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/load-state";
import { useAppToast } from "@/hooks/useAppToast";
import { useExpenses } from "@/hooks/useExpenses";
import { useT } from "@/hooks/useTranslations";
import { useWhen } from "@/hooks/useWhen";
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory } from "@/lib/db/expenses";
import {
  buildExpensesWorkbook,
  downloadWorkbook,
  todayFilename,
} from "@/lib/export/business-exports";
import { formatMoneyDisplay } from "@/lib/format-money";
import { sumMoney } from "@/lib/money";
import { matchesSearch } from "@/lib/search";

export function ExpensesView() {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const when = useWhen();
  const searchParams = useSearchParams();
  const fmt = React.useCallback(
    (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );
  const {
    expenses,
    createExpense,
    updateExpense,
    deleteExpense,
    restoreExpense,
    isCreating,
    isUpdating,
    isLoading,
    error,
    refetch,
  } = useExpenses();
  // "Anotar gasto" in the summary lands here with the form open.
  const [sheetOpen, setSheetOpen] = React.useState(() => searchParams.get("nuevo") === "1");
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [exporting, setExporting] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<ExpenseCategory | "all">("all");

  const data = React.useMemo(
    () =>
      expenses.filter(
        (e) =>
          (category === "all" || e.category === category) &&
          matchesSearch(
            search,
            t(`business.expenseSubcategory.${e.subcategory}`),
            t(`business.expenseCategory.${e.category}`),
            e.notes,
            e.amount
          )
      ),
    [category, expenses, search, t]
  );
  const narrowing = category !== "all" || !!search.trim();

  const columns = React.useMemo<ColumnDef<Expense>[]>(
    () => [
      {
        accessorKey: "date",
        header: t("business.date"),
        cell: ({ row }) => (
          <span className="inline-block whitespace-nowrap text-muted-foreground first-letter:uppercase">
            {when(row.original.date, { time: false })}
          </span>
        ),
      },
      {
        id: "what",
        accessorFn: (e) => t(`business.expenseSubcategory.${e.subcategory}`),
        header: t("business.expense"),
        cell: ({ row }) => (
          <>
            <span className="font-medium">
              {t(`business.expenseSubcategory.${row.original.subcategory}`)}
            </span>
            {row.original.notes ? (
              <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                {row.original.notes}
              </span>
            ) : null}
          </>
        ),
      },
      {
        accessorKey: "category",
        header: t("business.expenseCategoryLabel"),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {t(`business.expenseCategory.${row.original.category}`)}
          </span>
        ),
      },
      {
        accessorKey: "payment_method",
        header: t("business.expensePaymentMethodLabel"),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {t(`business.expensePaymentMethod.${row.original.payment_method}`)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: t("business.amount"),
        meta: { numeric: true },
        cell: ({ row }) => (
          <span className="text-sm font-medium">{fmt(row.original.amount)}</span>
        ),
      },
    ],
    [fmt, t, when]
  );

  function remove(expense: Expense) {
    void (async () => {
      setSheetOpen(false);
      try {
        await deleteExpense(expense.id);
        toast.undo(
          "toast.expenseDeleted",
          () => {
            restoreExpense(expense.id).then(
              () => toast.success("toast.restored"),
              (err) => toast.errorFrom(err)
            );
          },
          { total: fmt(expense.amount) }
        );
      } catch (err) {
        toast.errorFrom(err, "delete");
      }
    })();
  }

  return (
    <ListPage
      title={t("business.expensesTitle")}
      primary={{
        label: t("business.newExpense"),
        onClick: () => {
          setEditing(null);
          setSheetOpen(true);
        },
      }}
      secondary={
        <ExportExcelButton
          isExporting={exporting}
          onExport={async () => {
            setExporting(true);
            try {
              const sheets = buildExpensesWorkbook(data, t("business.sheetExpenses"), {
                category: (key) => t(`business.expenseCategory.${key}`),
                subcategory: (key) => t(`business.expenseSubcategory.${key}`),
                paymentMethod: (key) => t(`business.expensePaymentMethod.${key}`),
                yes: t("common.yes"),
                no: t("common.no"),
              });
              downloadWorkbook(sheets, todayFilename("gastos"));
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
          placeholder: t("business.searchExpenses"),
        }}
        chips={
          category === "all"
            ? []
            : [
                {
                  id: "category",
                  label: t(`business.expenseCategory.${category}`),
                  onRemove: () => setCategory("all"),
                },
              ]
        }
        fields={[
          {
            id: "expense-filter-category",
            label: t("business.expenseCategoryLabel"),
            value: category,
            onChange: (v) => setCategory(v as ExpenseCategory | "all"),
            options: [
              { value: "all", label: t("business.allCategories") },
              ...EXPENSE_CATEGORIES.map((key) => ({
                value: key,
                label: t(`business.expenseCategory.${key}`),
              })),
            ],
          },
        ]}
      />

      {narrowing && data.length > 1 ? (
        <p className="mb-3 text-sm tabular-nums">
          {t("business.expensesSum", {
            count: data.length,
            total: fmt(sumMoney(...data.map((e) => e.amount))),
          })}
        </p>
      ) : null}

      <DataTable
        data={data}
        columns={columns}
        getKey={(e) => e.id}
        onOpen={(e) => {
          setEditing(e);
          setSheetOpen(true);
        }}
        renderRow={(e) => ({
          title: t(`business.expenseSubcategory.${e.subcategory}`),
          detail: [when(e.date, { time: false }), e.notes].filter(Boolean).join(" · "),
          value: fmt(e.amount),
          valueDetail: t(`business.expenseCategory.${e.category}`),
        })}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        empty={
          narrowing ? (
            <EmptyState
              title={t("business.noExpensesMatch")}
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCategory("all");
                  }}
                >
                  {t("business.seeAll")}
                </Button>
              }
            />
          ) : (
            <EmptyState title={t("business.noExpenses")} body={t("business.noExpensesHint")} />
          )
        }
      />

      <ExpenseSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        expense={editing}
        isSubmitting={isCreating || isUpdating}
        onRemove={remove}
        onSubmit={async (values) => {
          try {
            if (editing) {
              await updateExpense({ id: editing.id, patch: values });
              toast.success("toast.expenseUpdated");
            } else {
              await createExpense(values);
              toast.success("toast.expenseSaved", { total: fmt(values.amount) });
            }
          } catch (err) {
            toast.errorFrom(err);
            throw err;
          }
        }}
      />
    </ListPage>
  );
}
