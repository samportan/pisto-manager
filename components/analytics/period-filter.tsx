"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/select-native";
import { useT } from "@/hooks/useTranslations";
import {
  insightsPeriodToMonth,
  isCalendarMonthPeriod,
  isNamedInsightsPeriod,
  monthToInsightsPeriod,
  type InsightsPeriod,
} from "@/lib/analytics/shared";
import { formatZonedMonthYear, getZonedParts, shiftCalendarMonth } from "@/lib/timezone";
import { cn } from "@/lib/utils";

const NAMED = [
  ["today", "business.periodToday"],
  ["this_month", "business.periodThisMonth"],
  ["last_month", "business.periodLastMonth"],
  ["last_30_days", "business.period30Days"],
  ["all_time", "business.periodAllTime"],
] as const;

type PeriodFilterProps = {
  value: InsightsPeriod;
  onChange: (period: InsightsPeriod) => void;
  className?: string;
};

/** One line: the arrows go month by month, the list jumps to any period. */
export function PeriodFilter({ value, onChange, className }: PeriodFilterProps) {
  const { t, intlLocale } = useT();
  const now = new Date();
  const current = getZonedParts(now);
  const viewing = insightsPeriodToMonth(value, now) ?? {
    year: current.year,
    month: current.month,
  };
  const atCurrentMonth = viewing.year === current.year && viewing.month === current.month;

  function step(by: number) {
    const next = shiftCalendarMonth(viewing.year, viewing.month, by);
    onChange(monthToInsightsPeriod(next.year, next.month, now));
  }

  return (
    <div className={cn("flex max-w-md items-center gap-2", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("common.previousMonth")}
        onClick={() => step(-1)}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
      <NativeSelect
        aria-label={t("business.periodLabel")}
        value={value}
        onChange={(e) => onChange(e.target.value as InsightsPeriod)}
        className="font-medium"
      >
        {NAMED.map(([key, label]) => (
          <option key={key} value={key}>
            {t(label)}
          </option>
        ))}
        {isCalendarMonthPeriod(value) ? (
          <option value={value}>
            {formatZonedMonthYear(viewing.year, viewing.month, intlLocale)}
          </option>
        ) : null}
      </NativeSelect>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("common.nextMonth")}
        disabled={atCurrentMonth}
        onClick={() => step(1)}
      >
        <ChevronRight className="size-5" aria-hidden />
      </Button>
    </div>
  );
}

/** "este mes", "en noviembre de 2026": to finish a sentence such as "Ganaste ...". */
export function usePeriodWords() {
  const { t, intlLocale } = useT();
  return (period: InsightsPeriod): string => {
    if (isNamedInsightsPeriod(period)) return t(`business.when.${period}`);
    const month = insightsPeriodToMonth(period);
    return month
      ? t("business.when.month", {
          month: formatZonedMonthYear(month.year, month.month, intlLocale),
        })
      : "";
  };
}
