"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";

import { SaleInsightsView } from "@/components/business/sale-insights-view";
import { SalesView } from "@/components/business/sales-view";
import { PageHeader } from "@/components/business/page-header";
import { SegmentedControl } from "@/components/ui/segmented";
import { useT } from "@/hooks/useTranslations";

type SalesTab = "list" | "insights";

export function SalesPage() {
  const { t } = useT();
  const searchParams = useSearchParams();
  const customerFilter = searchParams.get("customer") ?? undefined;
  const [tab, setTab] = React.useState<SalesTab>("list");

  const switcher = (
    <SegmentedControl
      className="flex w-full sm:inline-flex sm:w-auto"
      label={t("business.salesTitle")}
      value={tab}
      onChange={setTab}
      options={[
        { value: "list", label: t("business.salesTabList") },
        { value: "insights", label: t("business.salesTabInsights") },
      ]}
    />
  );

  if (tab === "list") return <SalesView switcher={switcher} customerFilter={customerFilter} />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
      <PageHeader title={t("business.salesTitle")} className="mb-5" />
      <div className="mb-5">{switcher}</div>
      <SaleInsightsView />
    </div>
  );
}
