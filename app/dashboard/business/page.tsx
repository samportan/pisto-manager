import { pageTitle } from "@/lib/i18n/page-metadata";
import { BusinessOverview } from "@/components/business/business-overview";

export const generateMetadata = pageTitle((m) => m.nav.overview);

export default function BusinessOverviewPage() {
  return <BusinessOverview />;
}
