"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { CreateOrganizationSheet } from "@/components/create-organization-sheet";
import { Button } from "@/components/ui/button";
import { LoadFailed } from "@/components/ui/load-state";
import { Splash } from "@/components/splash";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useT } from "@/hooks/useTranslations";

export function WorkspaceGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useT();
  const { activeOrg, organizations, isLoading, loadError, reload, setWorkspace } = useActiveOrganization();
  const [ready, setReady] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const isBusinessRoute = pathname?.startsWith("/dashboard/business") ?? false;
  const needsBusiness = !isLoading && isBusinessRoute && organizations.length === 0;

  React.useEffect(() => {
    if (isLoading) return;
    setReady(true);
  }, [isLoading]);

  if (isLoading || !ready) return <Splash written />;

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6">
        <LoadFailed onRetry={reload} />
      </div>
    );
  }

  if (needsBusiness) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16 sm:px-6">
        <h1 className="text-3xl leading-tight">{t("nav.needBusinessTitle")}</h1>
        <p className="mt-2 text-base text-muted-foreground">{t("nav.needBusinessBody")}</p>
        <Button size="lg" className="mt-8 sm:w-fit" onClick={() => setCreateOpen(true)}>
          {t("nav.createBusiness")}
        </Button>
        <CreateOrganizationSheet
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreated={(id) => {
            setWorkspace("business", id);
          }}
        />
      </div>
    );
  }

  if (activeOrg.kind !== "business" && isBusinessRoute) return <Splash written />;

  return <>{children}</>;
}
