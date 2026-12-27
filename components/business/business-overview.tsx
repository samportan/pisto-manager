"use client";

import * as React from "react";
import Link from "next/link";
import { Boxes, House, Receipt } from "lucide-react";

import { PeriodFilter, usePeriodWords } from "@/components/analytics/period-filter";
import { Answer, Change } from "@/components/business/answer";
import {
  BusinessRevenuePurchasesChart,
  HorizontalBarChart,
} from "@/components/business/business-overview-charts";
import { CashBalance } from "@/components/business/cash-balance";
import { PageHeader } from "@/components/business/page-header";
import { Row, RowList, Section } from "@/components/business/rows";
import { AnswerSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/ui/load-state";
import { useBusinessOverview } from "@/hooks/useBusinessAnalytics";
import { useT } from "@/hooks/useTranslations";
import { percentChange } from "@/lib/analytics/personal";
import {
  insightsPeriodToMonth,
  monthToInsightsPeriod,
  type InsightsPeriod,
} from "@/lib/analytics/shared";
import type { BusinessOverviewData, BusinessPnl } from "@/lib/db/analytics";
import { formatMoneyDisplay } from "@/lib/format-money";
import { isOutOfStock } from "@/lib/stock";
import { BUSINESS_TIMEZONE, calendarMonthKey } from "@/lib/timezone";
import { cn } from "@/lib/utils";

type Fmt = (v: number) => string;

const LOW_STOCK_HREF = "/dashboard/business/products?stock=low";

const RECORD_ACTIONS = [
  { href: "/dashboard/business/purchases/new", label: "business.actionPurchase", icon: Boxes },
  { href: "/dashboard/business/expenses?nuevo=1", label: "business.actionExpense", icon: Receipt },
  { href: "/dashboard/business/sell?modo=casa", label: "business.actionHouse", icon: House },
] as const;

export function BusinessOverview() {
  const { t, intlLocale, currency } = useT();
  const fmt = React.useCallback<Fmt>(
    (v) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );
  const [period, setPeriod] = React.useState<InsightsPeriod>("this_month");
  const { data, isLoading, error, refetch } = useBusinessOverview(period);
  const today = useBusinessOverview("today");

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
      <PageHeader title={t("nav.overview")} className="mb-5" />
      <PeriodFilter value={period} onChange={setPeriod} className="mb-7" />

      <LoadState
        loading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        skeleton={<AnswerSkeleton />}
      >
        {data ? (
          <Overview
            data={data}
            soldToday={today.data?.monthTotals.revenue}
            period={period}
            onPeriodChange={setPeriod}
            fmt={fmt}
          />
        ) : null}
      </LoadState>
    </div>
  );
}

function Overview({
  data,
  soldToday,
  period,
  onPeriodChange,
  fmt,
}: {
  data: BusinessOverviewData;
  soldToday?: number;
  period: InsightsPeriod;
  onPeriodChange: (period: InsightsPeriod) => void;
  fmt: Fmt;
}) {
  const { t, intlLocale } = useT();
  const when = usePeriodWords()(period);
  const { pnl, cashPosition: cash, prevTotals: prev } = data;
  const lost = pnl.storeProfit < 0;
  // A percentage means nothing when the previous month was a loss or zero.
  const change =
    prev && prev.storeProfit > 0 && !lost
      ? percentChange(pnl.storeProfit, prev.storeProfit)
      : null;

  const viewing = insightsPeriodToMonth(period);
  const activeMonthKey = viewing ? calendarMonthKey(viewing.year, viewing.month) : undefined;
  const chartMonths = data.series.map((m) => {
    const [y, mo] = m.key.split("-").map(Number);
    return {
      key: m.key,
      label: new Date(Date.UTC(y, mo - 1, 15, 12)).toLocaleDateString(intlLocale, {
        month: "short",
        timeZone: BUSINESS_TIMEZONE,
      }),
      revenue: m.revenue,
      purchases: m.purchases,
    };
  });

  return (
    <div className="grid grid-cols-1 gap-9 lg:grid-cols-2 lg:gap-x-10">
      <div className="space-y-9">
        <Answer
          label={t(lost ? "business.answerLost" : "business.answerEarned", { when })}
          figure={fmt(Math.abs(pnl.storeProfit))}
          negative={lost}
        >
          {change != null ? (
            <Change
              value={change}
              more={t("business.moreThanBefore")}
              less={t("business.lessThanBefore")}
            />
          ) : null}
          {pnl.personalExpenses > 0 ? (
            <p>
              {t("business.answerAfterDraws", {
                withdrawals: fmt(pnl.personalExpenses),
                net: fmt(pnl.netProfit),
              })}
            </p>
          ) : null}
        </Answer>

        <nav aria-label={t("business.actionsLabel")} className="grid grid-cols-3 gap-2">
          {RECORD_ACTIONS.map(({ href, label, icon: Icon }) => (
            <Button
              key={href}
              variant="outline"
              className="h-auto min-h-16 flex-col gap-1.5 px-1 py-2.5 text-center whitespace-normal"
              render={<Link href={href} />}
            >
              <Icon className="size-5" aria-hidden />
              {t(label)}
            </Button>
          ))}
        </nav>

        <Section title={t("business.nowTitle")}>
          <RowList>
            {soldToday != null ? (
              <Row
                title={t("business.soldToday")}
                value={fmt(soldToday)}
                href="/dashboard/business/sales"
              />
            ) : null}
            <Row
              title={t(cash.countedAt ? "business.shouldHave" : "business.cashNotCounted")}
              detail={cash.countedAt ? undefined : t("business.cashNotCountedShort")}
              value={cash.countedAt ? fmt(cash.availableBalance) : undefined}
              tone={cash.countedAt && cash.availableBalance < 0 ? "out" : "default"}
              href="#cash"
            />
            <Row
              title={t("business.accountsReceivable")}
              value={fmt(data.accountsReceivable)}
              href="/dashboard/business/contacts?deuda=1"
            />
            <Row
              title={t("business.lowStockItems")}
              value={t(
                data.lowStockCount === 1 ? "business.productCountOne" : "business.productCount",
                { count: data.lowStockCount }
              )}
              href={LOW_STOCK_HREF}
            />
          </RowList>
        </Section>

        {data.lowStockCount > 0 ? (
          <Section
            title={t("business.lowStockAlertTitle")}
            action={
              <Button
                variant="ghost"
                className="-mr-4 -mb-2"
                render={<Link href={LOW_STOCK_HREF} />}
              >
                {t("business.lowStockViewAll")}
              </Button>
            }
          >
            <RowList>
              {data.lowStockPreview.map((product) => (
                <Row
                  key={product.id}
                  title={product.name}
                  detail={t("business.lowStockWarnAt", { min: product.min_stock ?? 0 })}
                  value={
                    <span className="text-sm font-medium">
                      {isOutOfStock(product)
                        ? t("business.outOfStock")
                        : t("business.leftCount", { count: product.stock })}
                    </span>
                  }
                  tone={isOutOfStock(product) ? "out" : "default"}
                />
              ))}
            </RowList>
          </Section>
        ) : null}
      </div>

      <div className="space-y-9">
        <ProfitSection pnl={pnl} fmt={fmt} />

        <Section
          id="cash"
          title={t("business.cashPositionTitle")}
          note={t("business.cashPositionSubtitle")}
          className="scroll-mt-[calc(var(--top-bar)+1rem)]"
        >
          <CashBalance cash={cash} fmt={fmt} />
          <h3 className="mt-5 mb-2 text-sm font-medium first-letter:uppercase">
            {t("business.cashPeriodMovements", { when })}
          </h3>
          <SumLines
            fmt={fmt}
            lines={[
              { label: t("business.cashIncome"), value: cash.cashIncome },
              { label: t("business.bankIncome"), value: cash.bankIncome },
              { label: t("business.cashInventoryOut"), value: cash.inventoryPurchases, minus: true },
              { label: t("business.cashExpensesOut"), value: cash.totalExpenses, minus: true },
            ]}
          />
        </Section>

        <Section title={t("business.revenueVsPurchases")} note={t("business.chartClickMonth")}>
          <BusinessRevenuePurchasesChart
            data={chartMonths}
            activeKey={activeMonthKey}
            onSelectMonth={(key) => {
              const [y, mo] = key.split("-").map(Number);
              onPeriodChange(monthToInsightsPeriod(y, mo));
            }}
          />
        </Section>

        <Section title={t("business.topProductsPeriod", { when })}>
          <HorizontalBarChart
            data={data.topProducts.map((p) => ({ name: p.productName, total: p.revenue }))}
            emptyLabel={t("business.noSalesInPeriod")}
          />
        </Section>
      </div>
    </div>
  );
}

type SumLine = { label: string; value: number; minus?: boolean; result?: boolean; hint?: string };

/** The sum as it would be written by hand: what adds, what takes away, what is left. */
function SumLines({ lines, fmt }: { lines: SumLine[]; fmt: Fmt }) {
  return (
    <dl className="rounded-xl border border-border bg-card px-4 py-1.5">
      {lines.map((line) => (
        <div
          key={line.label}
          className={cn(
            "flex items-baseline justify-between gap-4 py-2 text-sm",
            line.result && "mb-1.5 border-t border-foreground/40 pt-2.5 font-semibold last:mb-0"
          )}
        >
          <dt className="min-w-0">
            {line.label}
            {line.hint ? (
              <span className="block text-xs font-normal text-muted-foreground">{line.hint}</span>
            ) : null}
          </dt>
          <dd
            className={cn(
              "shrink-0 tabular-nums",
              line.result && "text-base",
              line.value < 0 && "text-destructive"
            )}
          >
            {line.minus && line.value > 0 ? `− ${fmt(line.value)}` : fmt(line.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProfitSection({ pnl, fmt }: { pnl: BusinessPnl; fmt: Fmt }) {
  const { t } = useT();

  const notes: string[] = [];
  if (pnl.creditPending > 0) {
    notes.push(t("business.pnlNoteCredit", { amount: fmt(pnl.creditPending) }));
  }
  if (pnl.cogsEstimated > 0) {
    notes.push(t("business.pnlNoteEstimated", { amount: fmt(pnl.cogsEstimated) }));
  }
  if (pnl.missingCostLines > 0) {
    notes.push(t("business.pnlNoteMissingCost", { count: pnl.missingCostLines }));
  }
  if (pnl.inventoryAdjustments >= 0.005) {
    notes.push(t("business.pnlNoteShortage", { amount: fmt(pnl.inventoryAdjustments) }));
  } else if (pnl.inventoryAdjustments <= -0.005) {
    notes.push(t("business.pnlNoteSurplus", { amount: fmt(-pnl.inventoryAdjustments) }));
  }
  if (pnl.personalUseGoods >= 0.005) {
    notes.push(t("business.pnlNotePersonalGoods", { amount: fmt(pnl.personalUseGoods) }));
  }

  return (
    <Section title={t("business.pnlTitle")}>
      <SumLines
        fmt={fmt}
        lines={[
          { label: t("business.pnlRevenue"), value: pnl.revenue },
          { label: t("business.pnlCogs"), value: pnl.cogs, minus: true },
          { label: t("business.pnlGrossProfit"), value: pnl.grossProfit, result: true },
          { label: t("business.pnlOperatingExpenses"), value: pnl.operatingExpenses, minus: true },
          { label: t("business.pnlFinancialExpenses"), value: pnl.financialExpenses, minus: true },
          { label: t("business.pnlStoreProfit"), value: pnl.storeProfit, result: true },
          { label: t("business.pnlPersonalExpenses"), value: pnl.personalExpenses, minus: true },
          { label: t("business.pnlNetProfit"), value: pnl.netProfit, result: true },
        ]}
      />
      {notes.length > 0 ? (
        <details className="group mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium underline underline-offset-4">
            {t("business.pnlNotesTitle")}
          </summary>
          <ul className="list-disc space-y-2 pb-2 pl-5 text-sm text-muted-foreground">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </Section>
  );
}
