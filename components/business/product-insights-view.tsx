"use client";

import * as React from "react";

import { PeriodFilter, usePeriodWords } from "@/components/analytics/period-filter";
import { Answer } from "@/components/business/answer";
import { HorizontalBarChart } from "@/components/business/business-overview-charts";
import { ExportExcelButton } from "@/components/business/export-excel-button";
import { Row, RowList, Section } from "@/components/business/rows";
import { AnswerSkeleton } from "@/components/skeletons";
import { Button } from "@/components/ui/button";
import { LoadState } from "@/components/ui/load-state";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useProductInsightsAgg } from "@/hooks/useBusinessAnalytics";
import { useT } from "@/hooks/useTranslations";
import type { InsightsPeriod } from "@/lib/analytics/shared";
import {
  buildFullBusinessWorkbookOnDemand,
  downloadWorkbook,
  todayFilename,
} from "@/lib/export/business-exports";
import { formatMoneyDisplay } from "@/lib/format-money";
import { stockReasonLabels } from "@/lib/stock";

const ROWS_FIRST = 15;

export function ProductInsightsView() {
  const { t, intlLocale, currency } = useT();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const count = (v: number) => new Intl.NumberFormat(intlLocale).format(v);
  const [period, setPeriod] = React.useState<InsightsPeriod>("this_month");
  const [exporting, setExporting] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const when = usePeriodWords()(period);
  const { activeOrgId } = useActiveOrganization();
  const { data, isLoading, error, refetch } = useProductInsightsAgg(period);

  const ranking = data?.ranking ?? [];
  const topUnits = [...ranking].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 6);
  const rows = showAll ? ranking : ranking.slice(0, ROWS_FIRST);

  const handleExportAll = async () => {
    if (!activeOrgId) return;
    setExporting(true);
    try {
      const sheets = await buildFullBusinessWorkbookOnDemand({
        orgId: activeOrgId,
        ranking,
        labels: {
          products: t("business.sheetProducts"),
          adjustments: t("business.sheetAdjustments"),
          sales: t("business.sheetSales"),
          saleLines: t("business.sheetSaleLines"),
          purchases: t("business.sheetPurchases"),
          purchaseLines: t("business.sheetPurchaseLines"),
          expenses: t("business.sheetExpenses"),
          performance: t("business.sheetPerformance"),
        },
        reasonLabels: stockReasonLabels(t),
        expenseLabels: {
          category: (key) => t(`business.expenseCategory.${key}`),
          subcategory: (key) => t(`business.expenseSubcategory.${key}`),
          paymentMethod: (key) => t(`business.expensePaymentMethod.${key}`),
          yes: t("common.yes"),
          no: t("common.no"),
        },
      });
      downloadWorkbook(sheets, todayFilename("negocio-completo"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <PeriodFilter value={period} onChange={setPeriod} className="mb-7" />
      <LoadState
        loading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        skeleton={<AnswerSkeleton />}
      >
        {data ? (
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-2 lg:gap-x-10">
            <div className="space-y-9">
              <Answer
                label={t("business.answerProductProfit", { when })}
                figure={fmt(data.periodSales.estimatedMargin)}
                negative={data.periodSales.estimatedMargin < 0}
              >
                <p>
                  {t("business.answerProductSold", {
                    units: count(data.periodSales.unitsSold),
                    revenue: fmt(data.periodSales.revenue),
                  })}
                </p>
                <p>{t("business.marginDisclaimer")}</p>
              </Answer>

              <Section title={t("business.inventorySection")}>
                <RowList>
                  <Row
                    title={t("business.inventoryValueCost")}
                    value={fmt(data.inventory.inventoryValueCost)}
                  />
                  <Row
                    title={t("business.inventoryValueRetail")}
                    value={fmt(data.inventory.inventoryValueRetail)}
                  />
                  <Row
                    title={t("business.potentialMargin")}
                    value={fmt(data.inventory.potentialMargin)}
                  />
                  <Row
                    title={t("business.deadStock")}
                    value={t(
                      data.deadStockCount === 1
                        ? "business.productCountOne"
                        : "business.productCount",
                      { count: data.deadStockCount }
                    )}
                  />
                </RowList>
              </Section>

              <Section title={t("business.topByUnits")}>
                <HorizontalBarChart
                  data={topUnits
                    .filter((p) => p.unitsSold > 0)
                    .map((p) => ({ name: p.productName, total: p.unitsSold }))}
                  emptyLabel={t("business.noSalesInPeriod")}
                  format={count}
                />
              </Section>
            </div>

            <div className="space-y-6">
              <Section
                title={t("business.performanceTable")}
                note={t("business.performanceNote")}
              >
                {ranking.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("business.noSalesInPeriod")}</p>
                ) : (
                  <RowList>
                    {rows.map((p) => (
                      <Row
                        key={p.productId}
                        title={p.productName}
                        detail={t("business.performanceDetail", {
                          units: count(p.unitsSold),
                          revenue: fmt(p.revenue),
                        })}
                        value={fmt(p.estimatedMargin)}
                        valueDetail={
                          p.outOfStock
                            ? t("business.outOfStock")
                            : t(p.lowStock ? "business.leftCount" : "business.sellStock", {
                                count: count(p.stock),
                                stock: count(p.stock),
                              })
                        }
                        tone={p.estimatedMargin < 0 ? "out" : "default"}
                      />
                    ))}
                  </RowList>
                )}
                {ranking.length > rows.length ? (
                  <Button
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => setShowAll(true)}
                  >
                    {t("business.seeAllCount", { count: ranking.length })}
                  </Button>
                ) : null}
              </Section>
              <ExportExcelButton
                label={t("business.exportAll")}
                isExporting={exporting}
                onExport={handleExportAll}
              />
            </div>
          </div>
        ) : null}
      </LoadState>
    </>
  );
}
