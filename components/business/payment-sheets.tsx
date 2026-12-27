"use client";

import * as React from "react";
import Link from "next/link";

import { isoFromDatetimeLocal, toDatetimeLocalValue } from "@/components/business/add-sale-form";
import {
  CheckLine,
  FormField,
  MoreFields,
  SheetBody,
  SheetForm,
  SideSheet,
} from "@/components/business/sheet-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadState } from "@/components/ui/load-state";
import { MoneyInput, moneyInputToNumber } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/select-native";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAppToast } from "@/hooks/useAppToast";
import { useLastValue } from "@/hooks/useLastValue";
import {
  useOpenPurchasesBySupplier,
  useRecordPurchasePayment,
  useRecordSupplierPayment,
} from "@/hooks/usePurchasePayments";
import { useRecordCustomerPayment, useRecordSalePayment } from "@/hooks/useSalePayments";
import { useOpenSalesByCustomer } from "@/hooks/useSales";
import { useT } from "@/hooks/useTranslations";
import { useWhen } from "@/hooks/useWhen";
import type { Contact } from "@/lib/db/contacts";
import { previewSupplierPaymentFifo } from "@/lib/db/purchase-payments";
import type { PurchasePaymentMethod, PurchaseWithMeta } from "@/lib/db/purchases";
import { previewCustomerPaymentFifo } from "@/lib/db/sale-payments";
import type { PaymentMethod, SaleWithMeta } from "@/lib/db/sales";
import { formatMoneyDisplay } from "@/lib/format-money";
import { formatMoneyInputValue, isMoneyGreater, sumMoney } from "@/lib/money";

const CUSTOMER_METHODS = [
  { value: "cash", label: "business.paymentCash" },
  { value: "card", label: "business.paymentCard" },
  { value: "transfer", label: "business.paymentTransfer" },
] as const satisfies ReadonlyArray<{ value: PaymentMethod; label: string }>;

const SUPPLIER_METHODS = [
  { value: "cash", label: "business.paymentCash" },
  { value: "transfer", label: "business.paymentTransfer" },
  { value: "credit", label: "business.paymentCredit" },
] as const satisfies ReadonlyArray<{ value: PurchasePaymentMethod; label: string }>;

function useFmt() {
  const { intlLocale, currency } = useT();
  return (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale });
}

type PaymentValues<M> = { amount: number; payment_method: M; date: string; notes: string | null };

/** Amount and method; the date is now unless someone says otherwise. */
function PaymentForm<M extends string>({
  due,
  methods,
  methodLabel,
  allLabel,
  submitLabel,
  isSaving,
  onSave,
  onClose,
  top,
  /** Oldest first: which debts the amount typed would cover. */
  preview,
}: {
  due: number;
  methods: ReadonlyArray<{ value: M; label: string }>;
  methodLabel: string;
  allLabel: string;
  submitLabel: string;
  isSaving: boolean;
  onSave: (values: PaymentValues<M>) => Promise<unknown>;
  onClose: () => void;
  top?: React.ReactNode;
  preview?: (amount: number) => Array<{ id: string; date: string; applied: number }>;
}) {
  const { t } = useT();
  const fmt = useFmt();
  const when = useWhen();
  const toast = useAppToast();
  const [amount, setAmount] = React.useState("");
  const [method, setMethod] = React.useState<M>(methods[0].value);
  const [dateLocal, setDateLocal] = React.useState(() => toDatetimeLocalValue(new Date()));
  const [notes, setNotes] = React.useState("");
  const [touched, setTouched] = React.useState(false);

  const parsed = moneyInputToNumber(amount);
  const tooMuch = isMoneyGreater(parsed, due);
  const error = tooMuch
    ? t("business.errorPaymentExceedsBalance", { balance: fmt(due) })
    : touched && parsed <= 0
      ? t("business.errorPaymentAmount")
      : null;
  const rows = preview && parsed > 0 && !tooMuch ? preview(parsed) : [];

  async function handleSubmit() {
    setTouched(true);
    if (parsed <= 0 || tooMuch) return;
    try {
      await onSave({
        amount: parsed,
        payment_method: method,
        date: isoFromDatetimeLocal(dateLocal),
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      toast.errorFrom(err);
    }
  }

  return (
    <SheetForm
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={parsed > 0 && !tooMuch ? `${submitLabel} ${fmt(parsed)}` : submitLabel}
      isSubmitting={isSaving}
      disabled={due <= 0}
    >
      {top}
      <FormField id="payment-amount" label={t("business.paymentAmount")} error={error}>
        <MoneyInput
          id="payment-amount"
          className="h-14 text-2xl font-medium"
          value={amount}
          onChange={setAmount}
          aria-invalid={!!error || undefined}
          placeholder="0.00"
        />
      </FormField>
      <Button
        type="button"
        variant="outline"
        className="-mt-2 w-full"
        disabled={due <= 0}
        onClick={() => setAmount(formatMoneyInputValue(due))}
      >
        {allLabel} {fmt(due)}
      </Button>
      {rows.length > 1 ? (
        <div className="text-sm">
          <p className="text-muted-foreground">{t("business.paymentAllocationPreview")}</p>
          <ul className="mt-1 divide-y divide-border">
            {rows.map((row) => (
              <li key={row.id} className="flex justify-between gap-3 py-2 tabular-nums">
                <span>{when(row.date, { time: false })}</span>
                <span className="font-medium">{fmt(row.applied)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <FormField id="payment-method" label={methodLabel}>
        <NativeSelect
          id="payment-method"
          value={method}
          onChange={(e) => setMethod(e.target.value as M)}
        >
          {methods.map((m) => (
            <option key={m.value} value={m.value}>
              {t(m.label)}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <MoreFields label={t("business.paymentMore")}>
        <FormField id="payment-date" label={t("business.date")}>
          <Input
            id="payment-date"
            type="datetime-local"
            value={dateLocal}
            onChange={(e) => setDateLocal(e.target.value)}
          />
        </FormField>
        <FormField id="payment-notes" label={t("business.notes")}>
          <Textarea
            id="payment-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />
        </FormField>
      </MoreFields>
    </SheetForm>
  );
}

/** A payment on one credit sale. */
export function SalePaymentSheet({
  sale,
  onClose,
  onSaved,
}: {
  sale: SaleWithMeta | null;
  onClose: () => void;
  onSaved?: (sale: SaleWithMeta) => void;
}) {
  const { t } = useT();
  const fmt = useFmt();
  const toast = useAppToast();
  const { recordPayment, isRecording } = useRecordSalePayment();
  const shown = useLastValue(sale);
  const due = Number(shown?.balance_due ?? 0);

  return (
    <SideSheet
      open={!!sale}
      onOpenChange={(o) => !o && onClose()}
      busy={isRecording}
      title={t("business.recordPayment")}
      description={t("business.recordPaymentDescription", { balance: fmt(due) })}
    >
      {shown ? (
        <PaymentForm
          key={shown.id}
          due={due}
          methods={CUSTOMER_METHODS}
          methodLabel={t("business.paysWith")}
          allLabel={t("business.collectAll")}
          submitLabel={t("business.savePayment")}
          isSaving={isRecording}
          onClose={onClose}
          onSave={async (values) => {
            await recordPayment({ sale_id: shown.id, ...values });
            toast.success("toast.paymentRecorded", { total: fmt(values.amount) });
            onSaved?.(shown);
          }}
        />
      ) : null}
    </SideSheet>
  );
}

/** A payment to the supplier for one purchase. */
export function PurchasePaymentSheet({
  purchase,
  onClose,
}: {
  purchase: PurchaseWithMeta | null;
  onClose: () => void;
}) {
  const { t } = useT();
  const fmt = useFmt();
  const toast = useAppToast();
  const { recordPayment, isRecording } = useRecordPurchasePayment();
  const shown = useLastValue(purchase);
  const due = Number(shown?.balance_due ?? 0);

  return (
    <SideSheet
      open={!!purchase}
      onOpenChange={(o) => !o && onClose()}
      busy={isRecording}
      title={t("business.recordSupplierPayment")}
      description={t("business.recordSupplierPaymentDescription", { balance: fmt(due) })}
    >
      {shown ? (
        <PaymentForm
          key={shown.id}
          due={due}
          methods={SUPPLIER_METHODS}
          methodLabel={t("business.supplierPaymentMethod")}
          allLabel={t("business.payAll")}
          submitLabel={t("business.payNow")}
          isSaving={isRecording}
          onClose={onClose}
          onSave={async (values) => {
            await recordPayment({ purchase_id: shown.id, ...values });
            toast.success("toast.purchasePaymentRecorded", { total: fmt(values.amount) });
          }}
        />
      ) : null}
    </SideSheet>
  );
}

function DebtSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton still className="h-24 rounded-xl" />
      <Skeleton still index={1} className="h-14 rounded-lg" />
      <Skeleton still index={2} className="h-11 rounded-lg" />
    </div>
  );
}

/** Everything a customer owes, paid down oldest first. */
export function CustomerDebtSheet({
  contact,
  onClose,
}: {
  contact: Contact | null;
  onClose: () => void;
}) {
  const { t } = useT();
  const fmt = useFmt();
  const when = useWhen();
  const toast = useAppToast();
  const shown = useLastValue(contact);
  const { sales, isLoading, error, refetch } = useOpenSalesByCustomer(shown?.id ?? null);
  const { recordCustomerPayment, isRecording } = useRecordCustomerPayment();
  const due = sumMoney(...sales.map((s) => Number(s.balance_due)));

  return (
    <SideSheet
      open={!!contact}
      onOpenChange={(o) => !o && onClose()}
      busy={isRecording}
      title={shown?.name ?? ""}
      description={
        sales.length > 0 ? t("business.collectCustomerDebtDescription", { balance: fmt(due) }) : null
      }
    >
      {!shown || isLoading || error || sales.length === 0 ? (
        <SheetBody>
          <LoadState
            loading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            skeleton={<DebtSkeleton />}
          >
            <p className="text-sm text-muted-foreground">{t("business.noOpenSales")}</p>
          </LoadState>
        </SheetBody>
      ) : (
        <PaymentForm
          key={shown.id}
          due={due}
          methods={CUSTOMER_METHODS}
          methodLabel={t("business.paysWith")}
          allLabel={t("business.collectAll")}
          submitLabel={t("business.savePayment")}
          isSaving={isRecording}
          onClose={onClose}
          preview={(amount) =>
            previewCustomerPaymentFifo(
              sales.map((s) => ({ id: s.id, date: s.date, balance_due: Number(s.balance_due) })),
              amount
            ).map((r) => ({ id: r.sale_id, date: r.date, applied: r.applied }))
          }
          onSave={async (values) => {
            await recordCustomerPayment({ customer_id: shown.id, ...values });
            toast.success("toast.customerPaymentRecorded", {
              total: fmt(values.amount),
              name: shown.name,
            });
          }}
          top={
            <div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-medium">{t("business.openSales")}</h3>
                <Button
                  variant="ghost"
                  className="-mr-4"
                  render={<Link href={`/dashboard/business/sales?customer=${shown.id}`} />}
                >
                  {t("business.viewCustomerSales")}
                </Button>
              </div>
              <ul className="divide-y divide-border border-y border-border">
                {sales.map((sale) => (
                  <li key={sale.id} className="flex items-baseline justify-between gap-4 py-3">
                    <div>
                      <p className="text-sm">{when(sale.date)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {t("business.saleTotalShort", { total: fmt(sale.total) })}
                      </p>
                    </div>
                    <p className="font-medium tabular-nums">{fmt(sale.balance_due)}</p>
                  </li>
                ))}
              </ul>
            </div>
          }
        />
      )}
    </SideSheet>
  );
}

/**
 * Pay one or several open purchases of a supplier with a single payment.
 * The amount is split oldest-first across the purchases that are checked.
 */
export function SupplierDebtSheet({
  contact,
  onClose,
}: {
  contact: Contact | null;
  onClose: () => void;
}) {
  const { t } = useT();
  const fmt = useFmt();
  const when = useWhen();
  const toast = useAppToast();
  const shown = useLastValue(contact);
  const { purchases, isLoading, error, refetch } = useOpenPurchasesBySupplier(shown?.id ?? null);
  const { recordSupplierPayment, isRecording } = useRecordSupplierPayment();
  // Purchases the user unchecked. Everything else is selected, including new rows.
  const [excluded, setExcluded] = React.useState<ReadonlySet<string>>(new Set());

  const total = sumMoney(...purchases.map((p) => Number(p.balance_due)));
  const selected = purchases.filter((p) => !excluded.has(p.id));
  const due = sumMoney(...selected.map((p) => Number(p.balance_due)));

  function close() {
    setExcluded(new Set());
    onClose();
  }

  return (
    <SideSheet
      open={!!contact}
      onOpenChange={(o) => !o && close()}
      busy={isRecording}
      title={shown?.name ?? ""}
      description={
        purchases.length > 0
          ? t("business.paySupplierDebtDescription", { balance: fmt(total) })
          : null
      }
    >
      {!shown || isLoading || error || purchases.length === 0 ? (
        <SheetBody>
          <LoadState
            loading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            skeleton={<DebtSkeleton />}
          >
            <p className="text-sm text-muted-foreground">{t("business.noOpenPurchases")}</p>
          </LoadState>
        </SheetBody>
      ) : (
        <PaymentForm
          key={shown.id}
          due={due}
          methods={SUPPLIER_METHODS}
          methodLabel={t("business.supplierPaymentMethod")}
          allLabel={t("business.payAll")}
          submitLabel={t("business.payNow")}
          isSaving={isRecording}
          onClose={close}
          preview={(amount) =>
            previewSupplierPaymentFifo(
              selected.map((p) => ({ id: p.id, date: p.date, balance_due: Number(p.balance_due) })),
              amount
            ).map((r) => ({ id: r.purchase_id, date: r.date, applied: r.applied }))
          }
          onSave={async (values) => {
            await recordSupplierPayment({
              supplier_id: shown.id,
              purchase_ids: selected.map((p) => p.id),
              ...values,
            });
            toast.success("toast.supplierPaymentRecorded", {
              total: fmt(values.amount),
              name: shown.name,
            });
          }}
          top={
            <div>
              <h3 className="font-medium">{t("business.openPurchases")}</h3>
              {purchases.length > 1 ? (
                <p className="text-sm text-muted-foreground">{t("business.pickPurchases")}</p>
              ) : null}
              <ul className="mt-2 divide-y divide-border border-y border-border">
                {purchases.map((purchase) => (
                  <li key={purchase.id}>
                    <CheckLine
                      className="py-2.5"
                      checked={!excluded.has(purchase.id)}
                      onChange={(checked) => {
                        const next = new Set(excluded);
                        if (checked) next.delete(purchase.id);
                        else next.add(purchase.id);
                        setExcluded(next);
                      }}
                    >
                      <span className="min-w-0 flex-1">
                        {when(purchase.date, { time: false })}
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground tabular-nums">
                          {t("business.purchaseTotalShort", { total: fmt(purchase.total) })}
                          {purchase.notes ? ` · ${purchase.notes}` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-base font-medium tabular-nums">
                        {fmt(purchase.balance_due)}
                      </span>
                    </CheckLine>
                  </li>
                ))}
              </ul>
            </div>
          }
        />
      )}
    </SideSheet>
  );
}
