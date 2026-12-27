import { pageTitle } from "@/lib/i18n/page-metadata";
import { ProductsPage } from "@/components/business/products-page";

export const generateMetadata = pageTitle((m) => m.nav.products);

export default function ProductsPageRoute() {
  return <ProductsPage />;
}
