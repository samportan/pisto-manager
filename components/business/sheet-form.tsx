"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PendingLabel } from "@/components/ui/pending-label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

/** The side sheet of every form and detail. Its content starts fresh on each opening. */
export function SideSheet({
  open,
  onOpenChange,
  busy,
  wide,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Saving: it cannot be closed halfway. */
  busy?: boolean;
  /** For forms with a list of products. */
  wide?: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <SheetContent side="right" className={cn("w-full gap-0 overflow-hidden", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <SheetHeader className="border-b border-border pb-3.5">
          <SheetTitle className="[overflow-wrap:anywhere]">{title}</SheetTitle>
          <SheetDescription className={description ? undefined : "sr-only"}>
            {description ?? title}
          </SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}

export function SheetBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5",
        className
      )}
      {...props}
    />
  );
}

/** Pinned at the bottom: the main button under the thumb. */
export function SheetActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <SheetFooter
      className={cn(
        "flex-row border-t border-border bg-popover px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className
      )}
      {...props}
    />
  );
}

export function SheetForm({
  onSubmit,
  onCancel,
  submitLabel,
  pendingLabel,
  isSubmitting,
  disabled,
  children,
  after,
}: {
  onSubmit: () => void | Promise<void>;
  onCancel: () => void;
  submitLabel: string;
  pendingLabel?: string;
  isSubmitting?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  /** Below the fields, outside what this form saves. */
  after?: React.ReactNode;
}) {
  const { t } = useT();
  const id = React.useId();
  return (
    <>
      <SheetBody>
        <form
          id={id}
          onSubmit={(e) => {
            e.preventDefault();
            if (!isSubmitting) void onSubmit();
          }}
        >
          <fieldset disabled={isSubmitting} className="space-y-5">
            {children}
          </fieldset>
        </form>
        {after}
      </SheetBody>
      <SheetActions>
        <Button type="button" variant="outline" size="lg" onClick={onCancel} disabled={isSubmitting}>
          {t("common.cancel")}
        </Button>
        <Button
          type="submit"
          form={id}
          size="lg"
          className="min-w-0 flex-1"
          disabled={isSubmitting || disabled}
        >
          {isSubmitting ? (
            <PendingLabel label={pendingLabel ?? t("common.saving")} />
          ) : (
            submitLabel
          )}
        </Button>
      </SheetActions>
    </>
  );
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Yes or no, with the whole line as the target. */
export function CheckLine({
  checked,
  onChange,
  children,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-sm", className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 accent-primary"
      />
      {children}
    </label>
  );
}

/** What is rarely touched, one tap away. */
export function MoreFields({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 w-fit cursor-pointer items-center text-sm font-medium underline underline-offset-4">
        {label}
      </summary>
      <div className="space-y-5 pt-3">{children}</div>
    </details>
  );
}
