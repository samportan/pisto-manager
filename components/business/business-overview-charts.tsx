"use client";

import { useT } from "@/hooks/useTranslations";
import { formatMoneyDisplay } from "@/lib/format-money";
import { cn } from "@/lib/utils";

type RevenuePurchasesChartProps = {
  data: Array<{ key: string; label: string; revenue: number; purchases: number }>;
  activeKey?: string;
  onSelectMonth: (key: string) => void;
};

const BARS_HEIGHT = 150;

/** Sold against bought, month by month. Touching a month moves the whole page to it. */
export function BusinessRevenuePurchasesChart({
  data,
  activeKey,
  onSelectMonth,
}: RevenuePurchasesChartProps) {
  const { intlLocale, currency, t } = useT();
  const fmt = (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
  const max = Math.max(1, ...data.flatMap((d) => [d.revenue, d.purchases]));
  const active = data.find((d) => d.key === activeKey);

  return (
    <div className="space-y-3">
      <div className="flex gap-1" role="group" aria-label={t("business.revenueVsPurchases")}>
        {data.map((d) => {
          const selected = d.key === activeKey;
          return (
            <button
              key={d.key}
              type="button"
              aria-pressed={selected}
              aria-label={`${d.label}: ${t("business.sold")} ${fmt(d.revenue)}, ${t("business.bought")} ${fmt(d.purchases)}`}
              onClick={() => onSelectMonth(d.key)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-2 rounded-lg pt-2 pb-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "bg-muted" : "hover:bg-muted"
              )}
            >
              <span
                className="flex w-full items-end justify-center gap-0.5"
                style={{ height: BARS_HEIGHT }}
              >
                <span
                  className="w-3 rounded-t-sm bg-accent"
                  style={{ height: `${(d.revenue / max) * 100}%`, minHeight: d.revenue > 0 ? 3 : 0 }}
                />
                <span
                  className="w-3 rounded-t-sm bg-ink-fill"
                  style={{
                    height: `${(d.purchases / max) * 100}%`,
                    minHeight: d.purchases > 0 ? 3 : 0,
                  }}
                />
              </span>
              <span
                className={cn(
                  "text-xs",
                  selected ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {(
          [
            ["business.sold", "bg-accent", active?.revenue],
            ["business.bought", "bg-ink-fill", active?.purchases],
          ] as const
        ).map(([label, color, value]) => (
          <div key={label}>
            <dt className="flex items-center gap-2 text-muted-foreground">
              <span className={cn("size-2.5 rounded-sm", color)} aria-hidden />
              {t(label)}
            </dt>
            {value != null ? (
              <dd className="mt-0.5 font-medium tabular-nums">{fmt(value)}</dd>
            ) : null}
          </div>
        ))}
      </dl>
    </div>
  );
}

type HorizontalBarChartProps = {
  data: Array<{ name: string; total: number }>;
  emptyLabel: string;
  /** Money unless told otherwise. */
  format?: (value: number) => string;
};

export function HorizontalBarChart({ data, emptyLabel, format }: HorizontalBarChartProps) {
  const { intlLocale, currency } = useT();
  const show = format ?? ((v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }));
  const top = data.slice(0, 6);
  const max = Math.max(1, ...top.map((d) => d.total));

  if (top.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <ul className="space-y-3.5">
      {top.map((d, i) => (
        <li key={`${d.name}-${i}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="line-clamp-2 min-w-0 font-medium [overflow-wrap:anywhere]">{d.name}</span>
            <span className="shrink-0 tabular-nums">{show(d.total)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-sm bg-muted" aria-hidden>
            <div
              className="h-full rounded-sm bg-accent"
              style={{ width: `${(d.total / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
