"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, Settings } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  bottomMoreItems,
  bottomPrimaryItems,
  isNavActive,
} from "@/components/nav/nav-config";
import { usePrefetchBusinessRoute } from "@/hooks/usePrefetchBusinessRoute";
import { useT } from "@/hooks/useTranslations";

const SELL_HREF = "/dashboard/business/sell";
const moreItems = [
  ...bottomMoreItems,
  { titleKey: "nav.settings", href: "/dashboard/settings", icon: Settings },
];

const itemClass =
  "relative isolate flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[0.7rem] outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50";

function ActiveMark({ active }: { active: boolean }) {
  return active ? (
    <span aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-accent" />
  ) : null;
}

/** Answers the tap at once while the next screen is still on its way. Goes inside a Link. */
function TapMark({ active, bar = false }: { active: boolean; bar?: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {pending ? (
        <span
          aria-hidden
          data-tap-pending
          className="absolute inset-x-1 inset-y-0.5 -z-10 rounded-lg bg-muted"
        />
      ) : null}
      {bar ? <ActiveMark active={active || pending} /> : null}
    </>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useT();
  const prefetchRoute = usePrefetchBusinessRoute();
  // The screen where "Más" was opened: it closes by itself once the next one arrives.
  const [moreOpenAt, setMoreOpenAt] = React.useState<string | null>(null);
  if (moreOpenAt !== null && moreOpenAt !== pathname) setMoreOpenAt(null);
  const moreOpen = moreOpenAt === pathname;
  const setMoreOpen = (open: boolean) => setMoreOpenAt(open ? pathname : null);
  const moreActive = moreItems.some((item) => isNavActive(pathname, item.href));

  return (
    <>
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="gap-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <SheetHeader className="pb-2">
            <SheetTitle>{t("nav.more")}</SheetTitle>
            <SheetDescription className="sr-only">{t("nav.moreHint")}</SheetDescription>
          </SheetHeader>
          <ul className="px-2">
            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      if (item.href === pathname) setMoreOpen(false);
                    }}
                    onPointerDown={() => prefetchRoute(item.href)}
                    className={cn(
                      "relative isolate flex min-h-12 items-center gap-3 rounded-lg px-3 text-base",
                      active ? "bg-muted font-medium" : "hover:bg-muted active:bg-muted"
                    )}
                  >
                    <Icon className="size-5 text-muted-foreground" aria-hidden />
                    {t(item.titleKey)}
                    <TapMark active={active} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label={t("nav.main")}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {bottomPrimaryItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            const sell = item.href === SELL_HREF;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  // Reading starts when the finger lands, not when the page opens.
                  onPointerDown={() => prefetchRoute(item.href)}
                  className={cn(
                    itemClass,
                    sell
                      ? "gap-0.5 font-semibold text-foreground"
                      : active
                        ? "font-semibold text-foreground"
                        : "font-medium text-muted-foreground"
                  )}
                >
                  {sell ? (
                    <span className="flex h-8 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Icon className="size-5" aria-hidden />
                    </span>
                  ) : (
                    <Icon className="size-[1.35rem]" aria-hidden />
                  )}
                  <span className="max-w-full truncate leading-none">{t(item.titleKey)}</span>
                  <TapMark active={active} bar />
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              onClick={() => setMoreOpen(true)}
              className={cn(
                itemClass,
                moreActive ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
              )}
            >
              <Ellipsis className="size-[1.35rem]" aria-hidden />
              <span className="leading-none">{t("nav.more")}</span>
              <ActiveMark active={moreActive} />
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
