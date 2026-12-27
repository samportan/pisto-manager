import { pageTitle } from "@/lib/i18n/page-metadata";
import { NewPurchaseView } from "@/components/business/new-purchase-view";

export const generateMetadata = pageTitle((m) => m.business.newPurchaseTitle);

export default function NewPurchasePage() {
  return <NewPurchaseView />;
}
