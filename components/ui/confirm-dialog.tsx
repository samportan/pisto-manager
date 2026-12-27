"use client";

import * as React from "react";
import { Dialog } from "@base-ui/react/dialog";

import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/ui/pending-label";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  variant?: "default" | "destructive";
  isPending?: boolean;
  onConfirm: () => void | Promise<void>;
  onError?: (error: unknown) => void;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel: confirmLabelProp,
  cancelLabel: cancelLabelProp,
  pendingLabel,
  variant = "default",
  isPending,
  onConfirm,
  onError,
}: ConfirmDialogProps) {
  const { t } = useT();
  const confirmLabel = confirmLabelProp ?? t("common.confirm");
  const cancelLabel = cancelLabelProp ?? t("common.cancel");
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            "fixed inset-0 z-50 bg-black/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
          )}
        />
        <Dialog.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[min(calc(100vw-2rem),24rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-popover p-5 text-popover-foreground shadow-lg transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
          )}
        >
          <Dialog.Title className="text-lg leading-snug font-medium text-foreground">
            {title}
          </Dialog.Title>
          {description ? (
            <Dialog.Description className="mt-2 text-sm text-muted-foreground">
              {description}
            </Dialog.Description>
          ) : null}
          <div className="mt-5 grid grid-cols-2 gap-2 *:h-auto *:min-h-11 *:py-2 *:whitespace-normal sm:flex sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant={variant === "destructive" ? "destructive" : "default"}
              disabled={isPending}
              onClick={() => {
                void (async () => {
                  try {
                    await Promise.resolve(onConfirm());
                    onOpenChange(false);
                  } catch (err) {
                    onError?.(err);
                  }
                })();
              }}
            >
              {isPending ? (
                <PendingLabel label={pendingLabel ?? confirmLabel} />
              ) : (
                confirmLabel
              )}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
