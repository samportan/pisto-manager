import { pageTitle } from "@/lib/i18n/page-metadata";
import { SalesPage } from "@/components/business/sales-page";

export const generateMetadata = pageTitle((m) => m.nav.sales);

export default function BusinessSalesPage() {
  return <SalesPage />;
}
