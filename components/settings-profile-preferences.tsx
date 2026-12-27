"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { useTheme } from "next-themes";
import { CreateOrganizationSheet } from "@/components/create-organization-sheet";
import { PageHeader } from "@/components/business/page-header";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { LoadFailed } from "@/components/ui/load-state";
import { SegmentedControl } from "@/components/ui/segmented";
import { NativeSelect } from "@/components/ui/select-native";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useAppToast } from "@/hooks/useAppToast";
import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useProfile } from "@/hooks/useProfile";
import { useT } from "@/hooks/useTranslations";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { updateProfile } from "@/lib/db/profile";
import { type Locale } from "@/lib/i18n/config";

const CURRENCIES = ["USD", "MXN", "EUR", "COP", "GTQ"] as const;
const THEMES = ["light", "dark", "system"] as const;

/** Setting name and explanation on one side, its control on the other. */
function SettingRow({
  title,
  hint,
  htmlFor,
  children,
}: {
  title: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  const Title = htmlFor ? "label" : "h2";
  return (
    <section className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <div className="min-w-0">
        <Title htmlFor={htmlFor} className="text-base font-medium">
          {title}
        </Title>
        {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="shrink-0 *:w-full sm:w-64">{children}</div>
    </section>
  );
}

export function SettingsProfilePreferences({ email }: { email: string | null }) {
  const { t } = useT();
  const toast = useAppToast();
  const { userId } = useAuthUserId();
  const { profile, isLoading, error, refetch } = useProfile();
  const { locale, setLocale } = useUserPreferences();
  const { theme, setTheme } = useTheme();
  const { activeOrg, organizations, setWorkspace } = useActiveOrganization();
  const [saving, setSaving] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  // The saved theme is only known in the browser.
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  async function save(change: () => Promise<unknown>) {
    setSaving(true);
    try {
      await change();
      toast.success("settings.saved");
    } catch (err) {
      toast.errorFrom(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 md:py-8">
      <PageHeader title={t("settings.title")} className="mb-2" />

      <div className="divide-y divide-border">
        <SettingRow
          title={t("settings.store")}
          hint={organizations.length > 1 ? t("settings.storeHint") : undefined}
          htmlFor={organizations.length > 1 ? "settings-store" : undefined}
        >
          {organizations.length > 1 ? (
            <NativeSelect
              id="settings-store"
              value={activeOrg.kind === "business" ? activeOrg.id : ""}
              onChange={(e) => setWorkspace("business", e.target.value)}
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </NativeSelect>
          ) : (
            <p className="text-base break-words sm:text-right">
              {activeOrg.kind === "business" ? activeOrg.name : t("nav.noBusiness")}
            </p>
          )}
        </SettingRow>

        <SettingRow title={t("settings.appearance")} hint={t("settings.appearanceHint")}>
          <SegmentedControl
            label={t("settings.appearance")}
            value={mounted ? ((theme ?? "system") as (typeof THEMES)[number]) : null}
            onChange={setTheme}
            options={THEMES.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
          />
        </SettingRow>

        <SettingRow title={t("settings.language")} hint={t("settings.languageHint")}>
          <SegmentedControl
            label={t("settings.language")}
            value={locale}
            onChange={(next: Locale) => void save(() => setLocale(next))}
            options={[
              { value: "es", label: "Español" },
              { value: "en", label: "English" },
            ]}
          />
        </SettingRow>

        {error ? (
          <LoadFailed className="my-5" onRetry={() => void refetch()} />
        ) : (
          <SettingRow
            title={t("settings.currency")}
            hint={t("settings.currencyHint")}
            htmlFor="settings-currency"
          >
            <NativeSelect
              id="settings-currency"
              disabled={isLoading || saving || !userId}
              value={profile?.base_currency ?? "USD"}
              onChange={(e) => {
                const currency = e.target.value;
                if (!userId) return;
                void save(async () => {
                  await updateProfile(userId, { base_currency: currency });
                  await refetch();
                });
              }}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect>
          </SettingRow>
        )}

        <SettingRow title={t("settings.account")} hint={email ?? undefined}>
          <SignOutButton />
        </SettingRow>
      </div>

      <Button variant="ghost" className="mt-2 -ml-4" onClick={() => setCreateOpen(true)}>
        <Plus aria-hidden />
        {t("settings.addStore")}
      </Button>
      <CreateOrganizationSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => setWorkspace("business", id)}
      />
    </div>
  );
}
