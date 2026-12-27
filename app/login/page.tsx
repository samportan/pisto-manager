import { getRequestLocale, pageTitle } from "@/lib/i18n/page-metadata";
import { AuthPageShell } from "@/components/auth-page-shell";
import { getMessages } from "@/lib/i18n/get-messages";
import { LoginForm } from "./login-form";

export const generateMetadata = pageTitle((m) => m.auth.signIn);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; closed?: string }>;
}) {
  const { next, closed } = await searchParams;
  const messages = getMessages(await getRequestLocale());

  return (
    <AuthPageShell
      title={messages.auth.loginTitle}
      subtitle={messages.auth.loginSubtitle}
      brandLine={messages.auth.brandLine}
      brandNote={messages.auth.brandNote}
    >
      <LoginForm nextPath={next} sessionClosed={closed === "1"} />
    </AuthPageShell>
  );
}
