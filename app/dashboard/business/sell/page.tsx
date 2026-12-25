import type { Metadata } from "next";

import { QuickSellView } from "@/components/business/quick-sell-view";

export const metadata: Metadata = {
  title: "Vender",
  description: "Quick sale",
};

export default async function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string | string[] }>;
}) {
  const mode = (await searchParams).modo === "casa" ? "house" : "sale";
  return <QuickSellView key={mode} initialMode={mode} />;
}
