"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Copy, Mail } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

const ADMIN_EMAIL = "samportan@protonmail.com";

export function SignupForm() {
  const { t } = useT();
  const [copied, setCopied] = useState(false);

  const mailtoSubject = encodeURIComponent("Solicitud de acceso a Pisto");
  const mailtoBody = encodeURIComponent(
    `Hola Samuel,\n\nSolicito una cuenta para acceder a Pisto con los siguientes datos:\n\n- Nombre completo:\n- Nombre del negocio:\n- Correo para la cuenta:\n\n¡Gracias!`
  );
  const mailtoUrl = `mailto:${ADMIN_EMAIL}?subject=${mailtoSubject}&body=${mailtoBody}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(ADMIN_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback if clipboard API is blocked
      const textArea = document.createElement("textarea");
      textArea.value = ADMIN_EMAIL;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-base leading-relaxed">{t("auth.requestAccessInstructions")}</p>

      <div>
        <p className="text-sm text-muted-foreground">{t("auth.requestAccessWriteTo")}</p>
        <p className="mt-1 text-base font-medium break-all select-all">{ADMIN_EMAIL}</p>
      </div>

      <div className="flex flex-col gap-2">
        <a href={mailtoUrl} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
          <Mail aria-hidden />
          {t("auth.requestAccessSendEmail")}
        </a>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => void handleCopy()}
        >
          {copied ? <Check className="text-success" aria-hidden /> : <Copy aria-hidden />}
          {t(copied ? "auth.requestAccessEmailCopied" : "auth.requestAccessCopyEmail")}
        </Button>
      </div>

      <p className="text-center">
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline underline-offset-4"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {t("auth.requestAccessBackToLogin")}
        </Link>
      </p>
    </div>
  );
}
