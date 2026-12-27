"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PendingLabel } from "@/components/ui/pending-label";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

type DocumentFormPageProps = {
  backHref: string;
  backLabel: string;
  title: string;
  detailsTitle: string;
  detailsContent: React.ReactNode;
  linesTitle: string;
  linesContent: React.ReactNode;
  /** Products already chosen: what is left to fill comes first. */
  detailsFirst?: boolean;
  totalLabel: string;
  totalFormatted: string;
  summaryExtra?: React.ReactNode;
  cancelLabel: string;
  submitLabel: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  summaryTitle: string;
  /** Shown right above the save button: something to read before saving. */
  notice?: React.ReactNode;
  /** Phone bar: the button carries the amount ("Guardar $4.75"). */
  barSubmitLabel: string;
};

export function DocumentFormPage({
  backHref,
  backLabel,
  title,
  detailsTitle,
  detailsContent,
  linesTitle,
  linesContent,
  detailsFirst,
  totalLabel,
  totalFormatted,
  summaryExtra,
  cancelLabel,
  submitLabel,
  isSubmitting,
  onCancel,
  onSubmit,
  summaryTitle,
  notice,
  barSubmitLabel,
}: DocumentFormPageProps) {
  const { t } = useT();
  const pending = <PendingLabel label={t("common.saving")} />;
  const details = (
    <Card>
      <CardHeader>
        <CardTitle>{detailsTitle}</CardTitle>
      </CardHeader>
      <CardContent>{detailsContent}</CardContent>
    </Card>
  );
  const lines = (
    <Card>
      <CardHeader>
        <CardTitle>{linesTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">{linesContent}</CardContent>
    </Card>
  );

  return (
    <div
      className={cn(
        "flex min-h-full flex-1 flex-col overflow-x-hidden md:pb-8",
        notice
          ? "pb-[calc(15rem+env(safe-area-inset-bottom))]"
          : "pb-[calc(8.5rem+env(safe-area-inset-bottom))]"
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-2 pb-6 sm:px-6 md:py-6">
        <Link
          href={backHref}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>

        <h1 className="mt-1 mb-5 text-3xl leading-tight">{title}</h1>

        <form
          id="document-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isSubmitting) onSubmit();
          }}
          className="grid gap-6 md:grid-cols-[1fr_17rem] md:items-start xl:grid-cols-[1fr_19rem]"
        >
          <fieldset disabled={isSubmitting} className="contents">
          <div className="min-w-0 space-y-6">
            {detailsFirst ? details : lines}
            {detailsFirst ? lines : details}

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
                </CardHeader>
                <CardContent className="space-y-3">
                  {summaryExtra}
                  <div>
                    <p className="text-sm text-muted-foreground">{totalLabel}</p>
                    <p className="text-3xl leading-tight font-semibold tracking-[-0.02em] tabular-nums [overflow-wrap:anywhere]">
                      {totalFormatted}
                    </p>
                  </div>
                </CardContent>
              </Card>
              {notice}
              <div className="flex flex-col gap-2">
                <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? pending : submitLabel}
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
        className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 border-t border-border bg-background md:hidden"
      >
        {notice ? <div className="mx-auto max-w-6xl px-4 pt-3">{notice}</div> : null}
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            form="document-form"
            size="lg"
            className="min-w-0 flex-1 tabular-nums"
            disabled={isSubmitting}
          >
            {isSubmitting ? pending : barSubmitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
