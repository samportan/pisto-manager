"use client";

import * as React from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { ConnectionStrip, useOnline } from "@/components/connection-strip";
import { PistoLogo } from "@/components/pisto-logo";
import { BottomNav } from "@/components/nav/bottom-nav";
import { AppSidebar } from "@/components/nav/app-sidebar";
import { RefreshLine } from "@/components/refresh-line";
import { ThemeToggle } from "@/components/theme-toggle";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { usePrefetchBusinessRoute } from "@/hooks/usePrefetchBusinessRoute";
import { useT } from "@/hooks/useTranslations";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

/** The two screens used most are read ahead, once the first one has settled. */
const READ_AHEAD = ["/dashboard/business/sell", "/dashboard/business/sales"];

export function DashboardShell({
  children,
  email,
}: {
  children: React.ReactNode;
  email: string | null;
}) {
  const { t } = useT();
  const { activeOrg } = useActiveOrganization();
  const prefetchRoute = usePrefetchBusinessRoute();
  const online = useOnline();

  React.useEffect(() => {
    const timer = setTimeout(() => READ_AHEAD.forEach(prefetchRoute), 1500);
    return () => clearTimeout(timer);
  }, [prefetchRoute]);

  return (
    <SidebarProvider>
      <AppSidebar email={email} />
      <SidebarInset
        className="flex min-h-dvh flex-col bg-background"
        // Height of everything pinned on top, for bars that stick right below it.
        style={
          {
            "--top-bar": `calc(${online ? "3.5rem" : "6rem"} + env(safe-area-inset-top))`,
          } as React.CSSProperties
        }
      >
        <header className="sticky top-0 z-40 shrink-0 bg-background pt-[env(safe-area-inset-top)]">
          <div className="relative flex h-14 items-center gap-3 border-b border-border px-4 md:px-6">
            <SidebarTrigger className="hidden shrink-0 md:inline-flex" />
            <Link
              href="/dashboard/business"
              className="flex min-h-11 min-w-0 items-center gap-2.5 md:hidden"
              aria-label={t("nav.overview")}
            >
              <PistoLogo size={30} />
              <span className="truncate text-base font-medium">
                {activeOrg.kind === "business" ? activeOrg.name : "Pisto"}
              </span>
            </Link>
            {activeOrg.kind === "business" ? (
              <span className="hidden truncate text-sm font-medium md:inline">
                {activeOrg.name}
              </span>
            ) : null}
            <div className="ml-auto flex items-center gap-2">
              {email ? (
                <span className="hidden max-w-[14rem] truncate text-sm text-muted-foreground lg:inline">
                  {email}
                </span>
              ) : null}
              <span className="hidden md:inline-flex">
                <ThemeToggle />
              </span>
              <Link
                href="/dashboard/settings"
                aria-label={t("nav.settings")}
                className="-mr-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
              >
                <Settings className="size-5" aria-hidden />
              </Link>
            </div>
            <RefreshLine />
          </div>
          <ConnectionStrip />
        </header>
        <div className="relative flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
          {children}
        </div>
        <BottomNav />
      </SidebarInset>
    </SidebarProvider>
  );
}
