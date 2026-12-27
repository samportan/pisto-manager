"use client";

import { useCallback } from "react";

import { useT } from "@/hooks/useTranslations";
import { BUSINESS_TIMEZONE, subtractZonedDays, toZonedDateString } from "@/lib/timezone";

/** "Hoy, 3:45 p. m.", "Ayer", "12 dic": dates the way a person says them, in store time. */
export function useWhen() {
  const { t, intlLocale } = useT();
  return useCallback(
    (value: string, options?: { time?: boolean }) => {
      const date = new Date(value);
      const day = toZonedDateString(date);
      const today = toZonedDateString(new Date());
      const label =
        day === today
          ? t("common.today")
          : day === subtractZonedDays(today, 1)
            ? t("common.yesterday")
            : date.toLocaleDateString(intlLocale, {
                day: "numeric",
                month: "short",
                year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
                timeZone: BUSINESS_TIMEZONE,
              });
      if (options?.time === false) return label;
      const time = date.toLocaleTimeString(intlLocale, {
        hour: "numeric",
        minute: "2-digit",
        timeZone: BUSINESS_TIMEZONE,
      });
      return `${label}, ${time}`;
    },
    [intlLocale, t]
  );
}
