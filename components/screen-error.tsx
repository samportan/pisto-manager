"use client";

import * as React from "react";
import Link from "next/link";

import { StatePage } from "@/components/state-page";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/useTranslations";

/** A screen crashed. Says what is safe first: the owner is thinking about the money. */
export function ScreenError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();

  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatePage title={t("state.crashTitle")} body={t("state.crashBody")}>
      <Button size="lg" onClick={() => retry()}>
        {t("common.retry")}
      </Button>
      <Button size="lg" variant="outline" render={<Link href="/dashboard/business/sales" />}>
        {t("toast.review")}
      </Button>
    </StatePage>
  );
}
