"use client";

import { TriangleAlert } from "lucide-react";

import { useT } from "@/hooks/useTranslations";
import { formatMoneyDisplay } from "@/lib/format-money";
import type { RecentPurchase } from "@/lib/repeated-purchase";

export function RepeatedPurchaseNotice({ purchase }: { purchase: RecentPurchase }) {
  const { t, intlLocale, currency } = useT();
  const date = new Intl.DateTimeFormat(intlLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(purchase.date));

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border-2 border-warning bg-warning/15 px-3 py-2.5"
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{t("business.repeatedPurchaseTitle")}</p>
        <p>
          {t(
            purchase.receipt_status === "pending"
              ? "business.repeatedOrderBody"
              : "business.repeatedPurchaseBody",
            { date, total: formatMoneyDisplay(purchase.total, { currency, locale: intlLocale }) }
          )}
        </p>
      </div>
    </div>
  );
}
