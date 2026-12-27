"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateOrganizationSheet } from "@/components/create-organization-sheet";
import { useActiveOrganization } from "@/hooks/useActiveOrganization";
import { useT } from "@/hooks/useTranslations";
import { cn } from "@/lib/utils";

export function TeamSwitcher() {
  const router = useRouter();
  const { t } = useT();
  const { activeOrg, organizations, setWorkspace } = useActiveOrganization();
  const [open, setOpen] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const boxRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onOutsideClick(event: MouseEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [open]);

  return (
    <>
      <div className="relative" ref={boxRef}>
        <Button
          type="button"
          variant="ghost"
          className="h-auto min-h-11 w-full justify-between border border-sidebar-border bg-transparent px-2 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="truncate text-left text-sm font-semibold">
            {activeOrg.kind === "business" ? activeOrg.name : t("nav.noBusiness")}
          </span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </Button>
        {open ? (
          <div className="absolute z-50 mt-2 w-full rounded-md border border-border bg-popover p-1 shadow-md">
            {organizations.map((org) => (
              <button
                type="button"
                key={org.id}
                className={cn(
                  "min-h-11 w-full rounded-sm px-2 text-left text-sm hover:bg-muted md:min-h-9",
                  activeOrg.kind === "business" && activeOrg.id === org.id && "bg-muted"
                )}
                onClick={() => {
                  setWorkspace("business", org.id);
                  setOpen(false);
                  router.push("/dashboard/business");
                }}
              >
                {org.name}
              </button>
            ))}
            <div className="my-1 border-t border-border" />
            <button
              type="button"
              className="flex min-h-11 w-full items-center gap-2 rounded-sm px-2 md:min-h-9 text-left text-sm hover:bg-muted"
              onClick={() => {
                setOpen(false);
                setCreateOpen(true);
              }}
            >
              <Plus className="size-4" />
              {t("nav.createBusiness")}
            </button>
          </div>
        ) : null}
      </div>
      <CreateOrganizationSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => {
          setWorkspace("business", id);
          router.push("/dashboard/business");
        }}
      />
    </>
  );
}
