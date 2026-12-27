import { getRequestLocale, pageTitle } from "@/lib/i18n/page-metadata";
import { AuthPageShell } from "@/components/auth-page-shell";
import { getMessages } from "@/lib/i18n/get-messages";
import { SignupForm } from "./signup-form";

export const generateMetadata = pageTitle((m) => m.auth.requestAccess);

export default async function SignupPage() {
  const messages = getMessages(await getRequestLocale());

  return (
    <AuthPageShell
      title={messages.auth.requestAccessTitle}
      subtitle={messages.auth.requestAccessSubtitle}
      brandLine={messages.auth.brandLine}
      brandNote={messages.auth.brandNote}
    >
      <SignupForm />
    </AuthPageShell>
  );
}
