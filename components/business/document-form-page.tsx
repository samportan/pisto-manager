"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PendingLabel } from "@/components/ui/pending-label";
import { cn } from "@/lib/utils";

type DocumentFormPageProps = {
  backHref: string;
  backLabel: string;
  title: string;
  description: string;
  detailsTitle: string;
  detailsContent: React.ReactNode;
  linesTitle: string;
  linesContent: React.ReactNode;
  totalLabel: string;
  totalFormatted: string;
  summaryExtra?: React.ReactNode;
  cancelLabel: string;
  submitLabel: string;
  savingLabel: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  error?: string | null;
  summaryTitle: string;
  /** Shown right above the save button: something to read before saving. */
  notice?: React.ReactNode;
  /** Phone bar: the button carries the amount ("Guardar $4.75") instead of a separate total. */
  barSubmitLabel?: string;
};

export function DocumentFormPage({
  backHref,
  backLabel,
  title,
  description,
  detailsTitle,
  detailsContent,
  linesTitle,
  linesContent,
  totalLabel,
  totalFormatted,
  summaryExtra,
  cancelLabel,
  submitLabel,
  savingLabel,
  isSubmitting,
  onCancel,
  onSubmit,
  error,
  summaryTitle,
  notice,
  barSubmitLabel,
}: DocumentFormPageProps) {
  return (
    <div
      className={cn(
        "flex min-h-full flex-1 flex-col overflow-x-hidden md:pb-8",
        notice
          ? "pb-[calc(15rem+env(safe-area-inset-bottom))]"
          : "pb-[calc(8.5rem+env(safe-area-inset-bottom))]"
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href={backHref}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>

        <header className="mb-6">
          <h1 className="text-3xl leading-none sm:text-4xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        </header>

        {error ? (
          <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <form
          id="document-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="grid gap-6 md:grid-cols-[1fr_17rem] md:items-start xl:grid-cols-[1fr_19rem]"
        >
          <fieldset disabled={isSubmitting} className="contents">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{detailsTitle}</CardTitle>
              </CardHeader>
              <CardContent>{detailsContent}</CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                <CardTitle>{linesTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">{linesContent}</CardContent>
            </Card>

            {summaryExtra ? (
              <div className="rounded-xl border border-border bg-card px-4 py-4 md:hidden">
                {summaryExtra}
              </div>
            ) : null}
          </div>

          <aside className="hidden md:block">
            <div className="sticky top-6 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{summaryTitle}</CardTitle>
                  <CardDescription>{totalLabel}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {summaryExtra}
                  <p className="text-3xl font-bold tabular-nums tracking-tight">{totalFormatted}</p>
                </CardContent>
              </Card>
              {notice}
              <div className="flex flex-col gap-2">
                <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? (
                    <PendingLabel label={savingLabel} spinnerClassName="size-3.5" />
                  ) : (
                    submitLabel
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={onCancel}
                  disabled={isSubmitting}
                >
                  {cancelLabel}
                </Button>
              </div>
            </div>
          </aside>
          </fieldset>
        </form>
      </div>

      <div
        className={cn(
          "fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 border-t border-border bg-background md:hidden"
        )}
      >
        {notice ? <div className="mx-auto max-w-6xl px-4 pt-3">{notice}</div> : null}
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3">
          {barSubmitLabel ? null : (
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{totalLabel}</p>
              <p className="truncate text-lg font-bold tabular-nums">{totalFormatted}</p>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn("shrink-0 sm:size-default", barSubmitLabel && "h-12 px-4 text-base")}
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            form="document-form"
            size="sm"
            className={cn(
              "sm:size-default",
              barSubmitLabel ? "h-12 min-w-0 flex-1 text-base tabular-nums" : "shrink-0"
            )}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <PendingLabel label={savingLabel} spinnerClassName="size-3.5" />
            ) : (
              (barSubmitLabel ?? submitLabel)
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
