"use client";

import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select-native";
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

export type FilterChip = { id: string; label: string; onRemove: () => void };

export type FilterField = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** With options it is a choice; without them, a date. */
  options?: { value: string; label: string }[];
};

type ListFilterBarProps = {
  search: { value: string; onChange: (value: string) => void; placeholder: string };
  fields?: FilterField[];
  /** What is narrowing the list right now, each with its own way out. */
  chips?: FilterChip[];
  onClear?: () => void;
};

function Field({ field }: { field: FilterField }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={field.id}>{field.label}</Label>
      {field.options ? (
        <NativeSelect
          id={field.id}
          value={field.value}
          onChange={(e) => field.onChange(e.target.value)}
        >
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </NativeSelect>
      ) : (
        <Input
          id={field.id}
          type="date"
          value={field.value}
          onChange={(e) => field.onChange(e.target.value)}
        />
      )}
    </div>
  );
}

/** A choice that is either on or off, always in sight. */
export function FilterToggle({
  pressed,
  onChange,
  children,
}: {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={cn(pressed && "border-foreground bg-muted")}
    >
      {children}
      {pressed ? <X aria-hidden /> : null}
    </Button>
  );
}

export function ListFilterBar({
  search,
  fields = [],
  chips = [],
  onClear,
}: ListFilterBarProps) {
  const { t } = useT();
  const [open, setOpen] = React.useState(false);

  return (
    <div className="mb-4 space-y-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={search.placeholder}
            placeholder={search.placeholder}
            className="pl-10"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
          />
        </div>
        {fields.length > 0 ? (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            <SlidersHorizontal aria-hidden />
            {t("business.filters")}
          </Button>
        ) : null}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Button
              key={chip.id}
              type="button"
              variant="outline"
              className="h-auto min-h-11 border-foreground bg-muted py-2 text-left whitespace-normal"
              aria-label={`${t("common.remove")}: ${chip.label}`}
              onClick={chip.onRemove}
            >
              {chip.label}
              <X aria-hidden />
            </Button>
          ))}
          {onClear && chips.length > 1 ? (
            <Button type="button" variant="ghost" onClick={onClear}>
              {t("business.clearFilters")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {fields.length > 0 ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            className="mx-auto max-h-[85dvh] max-w-xl gap-0 overflow-y-auto md:rounded-t-xl md:border-x"
          >
            <SheetHeader>
              <SheetTitle>{t("business.filtersTitle")}</SheetTitle>
              <SheetDescription className="sr-only">{t("business.filters")}</SheetDescription>
            </SheetHeader>
            <div className="grid grid-cols-2 gap-4 px-4 pb-2">
              {fields.map((field) => (
                <div key={field.id} className={cn(field.options && "col-span-2 sm:col-span-1")}>
                  <Field field={field} />
                </div>
              ))}
            </div>
            <SheetFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button type="button" size="lg" onClick={() => setOpen(false)}>
                {t("business.showResults")}
              </Button>
              {onClear && chips.length > 0 ? (
                <Button type="button" variant="ghost" onClick={onClear}>
                  {t("business.clearFilters")}
                </Button>
              ) : null}
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
}
