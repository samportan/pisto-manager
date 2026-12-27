import { pageTitle } from "@/lib/i18n/page-metadata";
import { QuickSellView } from "@/components/business/quick-sell-view";

export const generateMetadata = pageTitle((m) => m.nav.sell);

export default async function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string | string[] }>;
}) {
  const mode = (await searchParams).modo === "casa" ? "house" : "sale";
  return <QuickSellView key={mode} initialMode={mode} />;
}
