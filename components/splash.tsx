"use client";

import { useT } from "@/hooks/useTranslations";
import { PistoLogo } from "@/components/pisto-logo";

/** Opening the app: the P is written once, the coin keeps the beat. */
export function Splash({ written = false }: { written?: boolean }) {
  const { t } = useT();
  return (
    <div
      role="status"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-5 bg-background px-6"
    >
      <PistoLogo size={76} drawing={written ? "written" : "writing"} />
      <p className="text-sm text-muted-foreground">{t("load.opening")}</p>
      <p className="appear-slow absolute bottom-[calc(2.5rem+env(safe-area-inset-bottom))] text-sm text-muted-foreground">
        {t("load.slow")}
      </p>
    </div>
  );
}
