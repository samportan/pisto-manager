import { pageTitle } from "@/lib/i18n/page-metadata";
import { NewSaleView } from "@/components/business/new-sale-view";

export const generateMetadata = pageTitle((m) => m.business.newSaleTitle);

export default function NewSalePage() {
  return <NewSaleView />;
}
