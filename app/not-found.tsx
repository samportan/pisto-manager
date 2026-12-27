"use client";

import Link from "next/link";

import { StatePage } from "@/components/state-page";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/useTranslations";

export default function NotFound() {
  const { t } = useT();
  return (
    <StatePage title={t("state.notFoundTitle")} body={t("state.notFoundBody")}>
      <Button size="lg" render={<Link href="/dashboard/business/sell" />}>
        {t("state.goSell")}
      </Button>
      <Button size="lg" variant="outline" render={<Link href="/dashboard/business" />}>
        {t("state.goOverview")}
      </Button>
    </StatePage>
  );
}
