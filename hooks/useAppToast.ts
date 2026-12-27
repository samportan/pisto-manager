"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";

import { useT } from "@/hooks/useTranslations";
import { isNetworkError, resolveErrorMessage, UserMessage } from "@/lib/rpc-error-messages";

type ToastValues = Record<string, string | number>;

/** One slot for save problems: a second try replaces the old message. */
const SAVE_PROBLEM = "save-problem";

/**
 * The app's only voice for short messages. See "Avisos" in DESIGN.md:
 * saved 4s, undo 7s, attention 5s; problems with money stay until closed.
 */
export function useAppToast() {
  const { t } = useT();
  const router = useRouter();

  return useMemo(() => {
    function unknown(reviewHref?: string) {
      toast.warning(t("toast.unknownTitle"), {
        id: SAVE_PROBLEM,
        description: t("toast.unknownBody"),
        duration: Infinity,
        action: reviewHref
          ? { label: t("toast.review"), onClick: () => router.push(reviewHref) }
          : undefined,
      });
    }

    return {
      /** Saved. Name what and how much. */
      success(key: string, values?: ToastValues) {
        toast.dismiss(SAVE_PROBLEM);
        toast.success(t(key, values), { duration: 4000 });
      },
      /** Done, and easy to take back. */
      undo(key: string, onUndo: () => void, values?: ToastValues, id?: string) {
        toast.success(t(key, values), {
          id,
          duration: 7000,
          action: { label: t("common.undo"), onClick: onUndo },
        });
      },
      /** Something to correct before going on; nothing was sent. */
      error(key: string, values?: ToastValues) {
        toast.warning(t(key, values), { duration: 5000 });
      },
      errorMessage(message: string) {
        toast.warning(message, { duration: 5000 });
      },
      /** No signal before sending: certain that nothing was saved. */
      offline() {
        toast.error(t("toast.offlineTitle"), {
          id: SAVE_PROBLEM,
          description: t("toast.offlineBody"),
          duration: Infinity,
        });
      },
      /**
       * A save or removal failed. When the connection dropped midway nobody
       * knows if it went through, so it says exactly that and never offers
       * to repeat it.
       */
      errorFrom(
        err: unknown,
        context: "save" | "delete" = "save",
        options?: { reviewHref?: string }
      ) {
        if (err instanceof UserMessage) {
          toast.warning(err.message, { duration: 5000 });
          return;
        }
        if (isNetworkError(err)) {
          unknown(options?.reviewHref);
          return;
        }
        toast.error(t(context === "delete" ? "toast.notDeletedTitle" : "toast.notSavedTitle"), {
          id: SAVE_PROBLEM,
          description: resolveErrorMessage(err, t, context),
          duration: Infinity,
        });
      },
    };
  }, [router, t]);
}
