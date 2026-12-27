"use client";

import * as React from "react";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PendingLabel } from "@/components/ui/pending-label";
import { useAppToast } from "@/hooks/useAppToast";
import { useT } from "@/hooks/useTranslations";

type ExportExcelButtonProps = {
  /** "Excel" unless the file holds something else. */
  label?: string;
  onExport: () => Promise<void>;
  isExporting?: boolean;
};

export function ExportExcelButton({ label, onExport, isExporting }: ExportExcelButtonProps) {
  const { t } = useT();
  const toast = useAppToast();

  return (
    <Button
      type="button"
      variant="outline"
      aria-label={label ?? t("business.downloadExcel")}
      disabled={isExporting}
      onClick={async () => {
        try {
          await onExport();
          toast.success("toast.exportReady");
        } catch {
          toast.error("business.exportError");
        }
      }}
    >
      {isExporting ? (
        <PendingLabel label={t("business.exporting")} />
      ) : (
        <>
          <Download aria-hidden />
          {label ?? "Excel"}
        </>
      )}
    </Button>
  );
}
