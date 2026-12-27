import { pageTitle } from "@/lib/i18n/page-metadata";
import { ContactsView } from "@/components/business/contacts-view";

export const generateMetadata = pageTitle((m) => m.nav.contacts);

export default function ContactsPage() {
  return <ContactsView />;
}
