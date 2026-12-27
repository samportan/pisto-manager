"use client";

import * as React from "react";
import { WifiOff } from "lucide-react";

import { useT } from "@/hooks/useTranslations";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function useOnline(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true
  );
}

/** Stays while there is no signal, so nobody finds out when charging. */
export function ConnectionStrip() {
  const { t } = useT();
  const online = useOnline();
  return (
    <div role="status">
      {online ? null : (
        <p className="flex h-10 items-center gap-2.5 bg-warning px-4 text-sm font-medium text-warning-foreground md:px-6">
          <WifiOff className="size-4 shrink-0" aria-hidden />
          {t("load.offline")}
        </p>
      )}
    </div>
  );
}
