"use client";

import * as React from "react";

import { PeriodFilter, usePeriodWords } from "@/components/analytics/period-filter";
import { Answer } from "@/components/business/answer";
import { HorizontalBarChart } from "@/components/business/business-overview-charts";
import { Row, RowList, Section } from "@/components/business/rows";
import { AnswerSkeleton } from "@/components/skeletons";
import { EmptyState, LoadState } from "@/components/ui/load-state";
import { useSaleInsights } from "@/hooks/useBusinessAnalytics";
import { useT } from "@/hooks/useTranslations";
import type { InsightsPeriod } from "@/lib/analytics/shared";
import type { PaymentMethod } from "@/lib/db/sales";
import { formatMoneyDisplay } from "@/lib/format-money";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "business.paymentCash",
  card: "business.paymentCard",
  transfer: "business.paymentTransfer",
};

export function SaleInsightsView() {
  const { t, intlLocale, currency } = useT();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const [period, setPeriod] = React.useState<InsightsPeriod>("this_month");
  const when = usePeriodWords()(period);
  const { data, isLoading, error, refetch } = useSaleInsights(period, t("business.walkIn"));
  const kpis = data?.kpis;

  return (
    <>
      <PeriodFilter value={period} onChange={setPeriod} className="mb-7" />
      <LoadState
        loading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        skeleton={<AnswerSkeleton />}
      >
        {!data || !kpis || kpis.saleCount === 0 ? (
          <EmptyState title={t("business.noSalesInPeriod")} body={t("business.tryOtherPeriod")} />
        ) : (
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-2 lg:gap-x-10">
            <div className="space-y-9">
              <Answer label={t("business.answerSold", { when })} figure={fmt(kpis.revenue)}>
                <p>
                  {t(kpis.saleCount === 1 ? "business.salesMadeOne" : "business.salesMade", {
                    count: kpis.saleCount,
                    average: fmt(kpis.avgTicket),
                  })}
                </p>
              </Answer>
              <RowList>
                <Row
                  title={t("business.estimatedMargin")}
                  detail={t("business.beforeExpenses")}
                  value={fmt(kpis.estimatedMargin)}
                />
                <Row title={t("business.collectedInPeriod")} value={fmt(kpis.collectedInPeriod)} />
                <Row
                  title={t("business.accountsReceivable")}
                  detail={t("business.accountsReceivableHint")}
                  value={fmt(kpis.accountsReceivable)}
                  href="/dashboard/business/contacts?deuda=1"
                />
              </RowList>
              <Section title={t("business.paymentBreakdown")}>
                <RowList>
                  {data.paymentMethods.map((p) => (
                    <Row
                      key={p.method}
                      title={t(METHOD_LABEL[p.method])}
                      detail={t(p.count === 1 ? "business.saleCountOne" : "business.saleCountMany", {
                        count: p.count,
                      })}
                      value={fmt(p.revenue)}
                    />
                  ))}
                </RowList>
              </Section>
            </div>
            <div className="space-y-9">
              <Section title={t("business.revenueByDay")}>
                <HorizontalBarChart
                  data={data.topDays.map((d) => ({
                    name: new Date(`${d.date}T12:00:00Z`).toLocaleDateString(intlLocale, {
                      weekday: "long",
                      day: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    }),
                    total: d.revenue,
                  }))}
                  emptyLabel={t("business.noSalesInPeriod")}
                />
              </Section>
              <Section title={t("business.topCustomers")}>
                <RowList>
                  {data.customerRanking.slice(0, 10).map((c) => (
                    <Row
                      key={c.customerId ?? "walk-in"}
                      title={c.customerName}
                      detail={t(
                        c.saleCount === 1 ? "business.saleCountOne" : "business.saleCountMany",
                        { count: c.saleCount }
                      )}
                      value={fmt(c.revenue)}
                      href={
                        c.customerId
                          ? `/dashboard/business/sales?customer=${c.customerId}`
                          : undefined
                      }
                    />
                  ))}
                </RowList>
              </Section>
            </div>
          </div>
        )}
      </LoadState>
    </>
  );
}
