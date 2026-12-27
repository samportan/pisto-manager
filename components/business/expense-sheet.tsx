"use client";

import * as React from "react";

import {
  CheckLine,
  FormField,
  MoreFields,
  SheetForm,
  SideSheet,
} from "@/components/business/sheet-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/select-native";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/hooks/useTranslations";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_SUBCATEGORIES_BY_CATEGORY,
  type Expense,
  type ExpenseCategory,
  type ExpensePaymentMethod,
  type NewExpense,
} from "@/lib/db/expenses";
import { formatMoneyInputValue, parseMoneyInput } from "@/lib/money";
import { toZonedDateString } from "@/lib/timezone";

export type ExpenseFormValues = Omit<NewExpense, "user_id" | "organization_id">;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** With an expense it edits it; without one it adds a new one. */
  expense: Expense | null;
  onSubmit: (values: ExpenseFormValues) => Promise<void>;
  onRemove: (expense: Expense) => void;
  isSubmitting?: boolean;
};

export function ExpenseSheet({ open, onOpenChange, expense, ...rest }: Props) {
  const { t } = useT();
  const [shown, setShown] = React.useState(expense);
  if (open && expense !== shown) setShown(expense);

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      busy={rest.isSubmitting}
      title={t(shown ? "business.editExpenseTitle" : "business.newExpenseTitle")}
    >
      <ExpenseForm
        key={shown?.id ?? "new"}
        expense={shown}
        onClose={() => onOpenChange(false)}
        {...rest}
      />
    </SideSheet>
  );
}

function ExpenseForm({
  expense,
  onSubmit,
  onRemove,
  isSubmitting,
  onClose,
}: Omit<Props, "open" | "onOpenChange"> & { onClose: () => void }) {
  const { t } = useT();
  const [amount, setAmount] = React.useState(
    expense ? formatMoneyInputValue(expense.amount) : ""
  );
  const [date, setDate] = React.useState(() => toZonedDateString(expense?.date ?? new Date()));
  const [category, setCategory] = React.useState<ExpenseCategory>(
    expense?.category ?? "operating"
  );
  const [subcategory, setSubcategory] = React.useState<string>(
    expense?.subcategory ?? EXPENSE_SUBCATEGORIES_BY_CATEGORY.operating[0]
  );
  const [paymentMethod, setPaymentMethod] = React.useState<ExpensePaymentMethod>(
    expense?.payment_method ?? "petty_cash"
  );
  const [isRecurring, setIsRecurring] = React.useState(expense?.is_recurring ?? false);
  const [notes, setNotes] = React.useState(expense?.notes ?? "");
  const [amountError, setAmountError] = React.useState(false);

  async function handleSubmit() {
    const parsed = parseMoneyInput(amount);
    if (parsed == null || parsed <= 0) {
      setAmountError(true);
      document.getElementById("expense-amount")?.focus();
      return;
    }
    try {
      await onSubmit({
        amount: parsed,
        date: new Date(`${date}T12:00:00`).toISOString(),
        category,
        subcategory,
        payment_method: paymentMethod,
        is_recurring: isRecurring,
        notes: notes.trim() || null,
      });
      onClose();
    } catch {
      // Already told; the form stays open with what was typed.
    }
  }

  return (
    <SheetForm
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={t(expense ? "business.saveChanges" : "business.saveExpense")}
      isSubmitting={isSubmitting}
      after={
        expense ? (
          <Button
            type="button"
            variant="ghost"
            className="mt-4 -ml-4 text-destructive hover:text-destructive"
            disabled={isSubmitting}
            onClick={() => onRemove(expense)}
          >
            {t("business.removeExpense")}
          </Button>
        ) : null
      }
    >
      <FormField
        id="expense-amount"
        label={t("business.amount")}
        error={amountError ? t("business.expenseAmountRequired") : null}
      >
        <MoneyInput
          id="expense-amount"
          className="h-14 text-2xl font-medium"
          value={amount}
          onChange={(value) => {
            setAmount(value);
            setAmountError(false);
          }}
          aria-invalid={amountError || undefined}
          placeholder="0.00"
        />
      </FormField>
      <FormField id="expense-category" label={t("business.expenseCategoryLabel")}>
        <NativeSelect
          id="expense-category"
          value={category}
          onChange={(e) => {
            const next = e.target.value as ExpenseCategory;
            setCategory(next);
            setSubcategory(EXPENSE_SUBCATEGORIES_BY_CATEGORY[next][0]);
          }}
        >
          {EXPENSE_CATEGORIES.map((key) => (
            <option key={key} value={key}>
              {t(`business.expenseCategory.${key}`)}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="expense-subcategory" label={t("business.expenseSubcategoryLabel")}>
        <NativeSelect
          id="expense-subcategory"
          value={subcategory}
          onChange={(e) => setSubcategory(e.target.value)}
        >
          {EXPENSE_SUBCATEGORIES_BY_CATEGORY[category].map((key) => (
            <option key={key} value={key}>
              {t(`business.expenseSubcategory.${key}`)}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="expense-payment-method" label={t("business.expensePaymentMethodLabel")}>
        <NativeSelect
          id="expense-payment-method"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as ExpensePaymentMethod)}
        >
          {EXPENSE_PAYMENT_METHODS.map((key) => (
            <option key={key} value={key}>
              {t(`business.expensePaymentMethod.${key}`)}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField id="expense-date" label={t("business.date")}>
        <Input
          id="expense-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </FormField>
      <MoreFields label={t("business.expenseMore")}>
        <CheckLine checked={isRecurring} onChange={setIsRecurring}>
          {t("business.expenseIsRecurring")}
        </CheckLine>
        <FormField id="expense-notes" label={t("business.notes")}>
          <Textarea
            id="expense-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
          />
        </FormField>
      </MoreFields>
    </SheetForm>
  );
}
