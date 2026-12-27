"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";

import { Row, RowList, type RowProps } from "@/components/business/rows";
import { ListSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/ui/load-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    numeric?: boolean;
  }
}

export const PAGE_SIZE = 25;

function columnAlign(meta: { numeric?: boolean } | undefined) {
  return meta?.numeric ? "text-right" : undefined;
}

type DataTableProps<T> = {
  /** Keep the same array between renders (useMemo): a new one goes back to page 1. */
  data: T[];
  /** The table of wide screens. */
  columns: ColumnDef<T, unknown>[];
  /** The line of a phone: name and amount first, support below. */
  renderRow: (item: T) => RowProps;
  getKey: (item: T) => string;
  /** The whole line opens the detail. */
  onOpen: (item: T) => void;
  isLoading?: boolean;
  /** Another page is on its way. */
  isPageLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Shown when there is nothing: an <EmptyState> with the next step. */
  empty: React.ReactNode;
  /** The server sends one page at a time. */
  paging?: { pageIndex: number; total: number; onChange: (pageIndex: number) => void };
};

/** Lines on a phone, a table on wide screens. Same data, same touch. */
export function DataTable<T>({
  data,
  columns,
  renderRow,
  getKey,
  onOpen,
  isLoading,
  isPageLoading,
  error,
  onRetry,
  empty,
  paging,
}: DataTableProps<T>) {
  const { t } = useT();
  const topRef = React.useRef<HTMLDivElement>(null);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [localPage, setLocalPage] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });
  const pageIndex = paging ? paging.pageIndex : localPage.pageIndex;

  const table = useReactTable({
    data,
    columns,
    getRowId: getKey,
    state: { sorting, pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: setSorting,
    onPaginationChange: paging ? undefined : setLocalPage,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: paging ? undefined : getPaginationRowModel(),
    manualPagination: !!paging,
    // One page from the server cannot be sorted as if it were everything.
    enableSorting: !paging,
    rowCount: paging?.total,
  });

  const rows = table.getRowModel().rows;
  const total = paging ? paging.total : data.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function goTo(next: number) {
    if (paging) paging.onChange(next);
    else setLocalPage((p) => ({ ...p, pageIndex: next }));
    topRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div ref={topRef} className="scroll-mt-[calc(var(--top-bar,0px)+1rem)]">
      <LoadState
        loading={!!isLoading || !!isPageLoading}
        error={error}
        onRetry={onRetry}
        skeleton={<ListSkeleton rows={8} />}
      >
        {rows.length === 0 ? (
          empty
        ) : (
          <>
            <RowList className="md:hidden">
              {rows.map((row) => (
                <Row
                  key={row.id}
                  onClick={() => onOpen(row.original)}
                  {...renderRow(row.original)}
                />
              ))}
            </RowList>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((group) => (
                    <TableRow key={group.id} className="hover:bg-transparent">
                      {group.headers.map((header) => {
                        const sorted = header.column.getIsSorted();
                        const label = flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        );
                        return (
                          <TableHead
                            key={header.id}
                            aria-sort={
                              sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined
                            }
                            className={columnAlign(header.column.columnDef.meta)}
                          >
                            {header.column.getCanSort() ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="-mx-1 inline-flex h-9 items-center gap-1 rounded-md px-1 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                              >
                                {label}
                                {sorted === "asc" ? (
                                  <ArrowUp className="size-3.5" aria-hidden />
                                ) : sorted === "desc" ? (
                                  <ArrowDown className="size-3.5" aria-hidden />
                                ) : null}
                              </button>
                            ) : (
                              label
                            )}
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      className="cursor-pointer outline-none focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
                      onClick={() => onOpen(row.original)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && e.target === e.currentTarget) {
                          onOpen(row.original);
                        }
                      }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className={cn(columnAlign(cell.column.columnDef.meta))}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </LoadState>

      {pages > 1 && !isLoading && !error ? (
        <nav
          aria-label={t("business.pagesLabel")}
          className="mt-4 flex items-center justify-between gap-3"
        >
          <Button
            type="button"
            variant="outline"
            disabled={pageIndex <= 0 || isPageLoading}
            onClick={() => goTo(pageIndex - 1)}
          >
            <ChevronLeft aria-hidden />
            {t("business.prevPage")}
          </Button>
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("business.tableShowing", {
              from: pageIndex * PAGE_SIZE + 1,
              to: Math.min((pageIndex + 1) * PAGE_SIZE, total),
              total,
            })}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={pageIndex >= pages - 1 || isPageLoading}
            onClick={() => goTo(pageIndex + 1)}
          >
            {t("business.nextPage")}
            <ChevronRight aria-hidden />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
