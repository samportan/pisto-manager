"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/business/page-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PrimaryAction = { label: string; href?: string; onClick?: () => void };

function ActionButton({ action, className }: { action: PrimaryAction; className?: string }) {
  return (
    <Button
      type="button"
      size="lg"
      className={className}
      onClick={action.onClick}
      render={action.href ? <Link href={action.href} /> : undefined}
    >
      <Plus className="size-5" aria-hidden />
      {action.label}
    </Button>
  );
}

/**
 * The list template: title, the way to narrow it, the lines. On a phone the main
 * action waits under the thumb, right above the menu.
 */
export function ListPage({
  title,
  primary,
  secondary,
  switcher,
  children,
}: {
  title: string;
  primary?: PrimaryAction & { desktopOnly?: boolean };
  secondary?: React.ReactNode;
  switcher?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pinned = primary && !primary.desktopOnly;
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8",
        pinned && "pb-24 md:pb-8"
      )}
    >
      <PageHeader
        title={title}
        className="mb-5"
        actions={
          <>
            {secondary}
            {primary ? <ActionButton action={primary} className="hidden md:inline-flex" /> : null}
          </>
        }
      />
      {switcher ? <div className="mb-5">{switcher}</div> : null}
      {children}
      {pinned ? (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background px-4 py-2.5 md:hidden">
          <ActionButton action={primary} className="w-full" />
        </div>
      ) : null}
    </div>
  );
}
