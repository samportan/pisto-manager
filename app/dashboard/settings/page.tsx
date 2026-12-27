import { pageTitle } from "@/lib/i18n/page-metadata";
import { createClient } from "@/lib/server";
import { isSupabaseConfigured } from "@/lib/supabase-config";
import { SettingsProfilePreferences } from "@/components/settings-profile-preferences";

export const generateMetadata = pageTitle((m) => m.settings.title);

export default async function SettingsPage() {
  let email: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? null;
  }

  return <SettingsProfilePreferences email={email} />;
}
