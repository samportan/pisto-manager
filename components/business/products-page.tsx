"use client";

import * as React from "react";

import { ProductInsightsView } from "@/components/business/product-insights-view";
import { ProductsView } from "@/components/business/products-view";
import { PageHeader } from "@/components/business/page-header";
import { SegmentedControl } from "@/components/ui/segmented";
import { useT } from "@/hooks/useTranslations";

type ProductsTab = "catalog" | "insights";

export function ProductsPage() {
  const { t } = useT();
  const [tab, setTab] = React.useState<ProductsTab>("catalog");

  const switcher = (
    <SegmentedControl
      className="flex w-full sm:inline-flex sm:w-auto"
      label={t("business.productsTitle")}
      value={tab}
      onChange={setTab}
      options={[
        { value: "catalog", label: t("business.productsTabCatalog") },
        { value: "insights", label: t("business.productsTabInsights") },
      ]}
    />
  );

  if (tab === "catalog") return <ProductsView switcher={switcher} />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
      <PageHeader title={t("business.productsTitle")} className="mb-5" />
      <div className="mb-5">{switcher}</div>
      <ProductInsightsView />
    </div>
  );
}
