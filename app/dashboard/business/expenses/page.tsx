import { pageTitle } from "@/lib/i18n/page-metadata";
import { ExpensesView } from "@/components/business/expenses-view";

export const generateMetadata = pageTitle((m) => m.nav.expenses);

export default function ExpensesPage() {
  return <ExpensesView />;
}
