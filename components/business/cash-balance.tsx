"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { useAppToast } from "@/hooks/useAppToast";
import { useCreateCashCount } from "@/hooks/useCashCount";
import { useT } from "@/hooks/useTranslations";
import type { BusinessCashPosition } from "@/lib/db/analytics";
import { parseMoneyInput } from "@/lib/money";
import { BUSINESS_TIMEZONE } from "@/lib/timezone";
import { cn } from "@/lib/utils";

export function CashBalance({
  cash,
  fmt,
}: {
  cash: BusinessCashPosition;
  fmt: (v: number) => string;
}) {
  const { t, intlLocale } = useT();
  const toast = useAppToast();
  const { createCashCount, isSaving } = useCreateCashCount();
  const [open, setOpen] = React.useState(false);
  const [cashText, setCashText] = React.useState("");
  const [bankText, setBankText] = React.useState("");

  const cashAmount = parseMoneyInput(cashText);
  // An empty bank field means there is no money in the bank.
  const bankAmount = bankText.trim() ? parseMoneyInput(bankText) : 0;
  const valid =
    cashAmount !== null && bankAmount !== null && cashAmount >= 0 && bankAmount >= 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || isSaving) return;
    try {
      await createCashCount({ cash_amount: cashAmount, bank_amount: bankAmount });
      toast.success("business.cashCountSaved");
      setCashText("");
      setBankText("");
      setOpen(false);
    } catch (err) {
      toast.errorFrom(err);
    }
  }

  return (
    <div className="rounded-lg bg-muted/50 p-4">
      {cash.countedAt ? (
        <>
          <p className="text-xs text-muted-foreground">{t("business.cashAvailableBalance")}</p>
          <p
            className={cn(
              "mt-1 font-display text-3xl tabular-nums",
              cash.availableBalance < 0 && "text-destructive"
            )}
          >
            {fmt(cash.availableBalance)}
          </p>
          <p className="mt-1 text-sm tabular-nums text-muted-foreground">
            {t("business.cashBalanceSplit", {
              cash: fmt(cash.cashBalance),
              bank: fmt(cash.bankBalance),
            })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("business.cashCountedAt", {
              date: new Date(cash.countedAt).toLocaleString(intlLocale, {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: BUSINESS_TIMEZONE,
              }),
            })}
          </p>
        </>
      ) : (
        <>
          <p className="text-sm font-medium">{t("business.cashNotCounted")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("business.cashNotCountedHint")}
          </p>
        </>
      )}

      {open ? (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cash-count-cash">{t("business.cashCountCash")}</Label>
              <MoneyInput
                id="cash-count-cash"
                value={cashText}
                onChange={setCashText}
                placeholder="0.00"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cash-count-bank">{t("business.cashCountBank")}</Label>
              <MoneyInput
                id="cash-count-bank"
                value={bankText}
                onChange={setBankText}
                placeholder="0.00"
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("business.cashCountHint")}</p>
          <div className="flex gap-2">
            <Button type="submit" disabled={!valid || isSaving}>
              {isSaving ? t("common.saving") : t("common.save")}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          className="mt-3"
          variant={cash.countedAt ? "outline" : "default"}
          onClick={() => setOpen(true)}
        >
          {t(cash.countedAt ? "business.cashCountAgain" : "business.cashCountStart")}
        </Button>
      )}
    </div>
  );
}
