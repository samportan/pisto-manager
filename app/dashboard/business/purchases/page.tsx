import { pageTitle } from "@/lib/i18n/page-metadata";
import { PurchasesView } from "@/components/business/purchases-view";

export const generateMetadata = pageTitle((m) => m.nav.purchases);

export default function PurchasesPage() {
  return <PurchasesView />;
}
