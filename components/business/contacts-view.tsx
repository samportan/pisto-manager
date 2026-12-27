"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Phone } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { ContactSheet } from "@/components/business/contact-sheet";
import { DataTable } from "@/components/business/data-table";
import { DetailTotal, Facts } from "@/components/business/detail";
import { FilterToggle, ListFilterBar } from "@/components/business/list-filter-bar";
import { ListPage } from "@/components/business/list-page";
import { CustomerDebtSheet, SupplierDebtSheet } from "@/components/business/payment-sheets";
import { SheetActions, SheetBody, SideSheet } from "@/components/business/sheet-form";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/load-state";
import { useAppToast } from "@/hooks/useAppToast";
import { useContacts } from "@/hooks/useContacts";
import { useLastValue } from "@/hooks/useLastValue";
import { useSupplierBalances } from "@/hooks/usePurchasePayments";
import { useCustomerBalances } from "@/hooks/useSales";
import { useT } from "@/hooks/useTranslations";
import type { Contact } from "@/lib/db/contacts";
import { formatMoneyDisplay } from "@/lib/format-money";
import { sumMoney } from "@/lib/money";
import { matchesSearch } from "@/lib/search";

type Balances = { owesYou: number; youOwe: number };

const TYPE_LABEL: Record<Contact["type"], string> = {
  customer: "business.customer",
  supplier: "business.supplier",
  both: "business.bothTypes",
};

export function ContactsView() {
  const { t, intlLocale, currency } = useT();
  const toast = useAppToast();
  const searchParams = useSearchParams();
  const fmt = React.useCallback(
    (v: number) => formatMoneyDisplay(v, { currency, locale: intlLocale }),
    [currency, intlLocale]
  );
  const {
    contacts,
    createContact,
    updateContact,
    deleteContact,
    restoreContact,
    isCreating,
    isUpdating,
    isLoading,
    error,
    refetch,
  } = useContacts();
  const customers = useCustomerBalances();
  const suppliers = useSupplierBalances();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Contact | null>(null);
  const [detail, setDetail] = React.useState<Contact | null>(null);
  const [collecting, setCollecting] = React.useState<Contact | null>(null);
  const [paying, setPaying] = React.useState<Contact | null>(null);
  const [search, setSearch] = React.useState("");
  const [owingOnly, setOwingOnly] = React.useState(() => searchParams.get("deuda") === "1");
  const shownDetail = useLastValue(detail);

  const balances = React.useMemo(() => {
    const map = new Map<string, Balances>();
    for (const c of contacts) {
      map.set(c.id, {
        owesYou:
          c.type === "supplier"
            ? 0
            : Number(customers.balances.find((b) => b.customer_id === c.id)?.balance_due ?? 0),
        youOwe:
          c.type === "customer"
            ? 0
            : Number(suppliers.balances.find((b) => b.supplier_id === c.id)?.balance_due ?? 0),
      });
    }
    return map;
  }, [contacts, customers.balances, suppliers.balances]);

  const balanceOf = React.useCallback(
    (c: Contact) => balances.get(c.id) ?? { owesYou: 0, youOwe: 0 },
    [balances]
  );

  const totalOwed = sumMoney(...[...balances.values()].map((b) => b.owesYou));

  const data = React.useMemo(() => {
    const found = contacts.filter(
      (c) =>
        (!owingOnly || balanceOf(c).owesYou > 0) &&
        matchesSearch(search, c.name, c.phone, c.email)
    );
    // Who owes the most comes first.
    return owingOnly
      ? found.sort((a, b) => balanceOf(b).owesYou - balanceOf(a).owesYou)
      : found;
  }, [balanceOf, contacts, owingOnly, search]);

  const columns = React.useMemo<ColumnDef<Contact>[]>(
    () => [
      {
        accessorKey: "name",
        header: t("business.name"),
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "type",
        header: t("business.type"),
        cell: ({ row }) => (
          <span className="text-muted-foreground">{t(TYPE_LABEL[row.original.type])}</span>
        ),
      },
      {
        accessorKey: "phone",
        header: t("business.phone"),
        enableSorting: false,
        cell: ({ row }) => row.original.phone ?? "",
      },
      {
        id: "owes",
        accessorFn: (c) => balanceOf(c).owesYou,
        header: t("business.receivableFromCustomer"),
        meta: { numeric: true },
        cell: ({ row }) => {
          const { owesYou } = balanceOf(row.original);
          return owesYou > 0 ? <span className="text-sm font-medium">{fmt(owesYou)}</span> : null;
        },
      },
      {
        id: "owed",
        accessorFn: (c) => balanceOf(c).youOwe,
        header: t("business.payableToSupplier"),
        meta: { numeric: true },
        cell: ({ row }) => {
          const { youOwe } = balanceOf(row.original);
          return youOwe > 0 ? <span className="text-sm font-medium">{fmt(youOwe)}</span> : null;
        },
      },
    ],
    [balanceOf, fmt, t]
  );

  function remove(contact: Contact) {
    void (async () => {
      setDetail(null);
      try {
        await deleteContact(contact.id);
        toast.undo(
          "toast.contactDeleted",
          () => {
            restoreContact(contact.id).then(
              () => toast.success("toast.restored"),
              (err) => toast.errorFrom(err)
            );
          },
          { name: contact.name }
        );
      } catch (err) {
        toast.errorFrom(err, "delete");
      }
    })();
  }

  const shownBalance = shownDetail ? balanceOf(shownDetail) : null;

  return (
    <ListPage
      title={t("business.contactsTitle")}
      primary={{
        label: t("business.newContact"),
        onClick: () => {
          setEditing(null);
          setFormOpen(true);
        },
      }}
    >
      <ListFilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: t("business.searchContacts"),
        }}
      />
      {totalOwed > 0 || owingOnly ? (
        <div className="mb-4">
          <FilterToggle pressed={owingOnly} onChange={setOwingOnly}>
            {t("business.filterOwing", { total: fmt(totalOwed) })}
          </FilterToggle>
        </div>
      ) : null}

      <DataTable
        data={data}
        columns={columns}
        getKey={(c) => c.id}
        onOpen={setDetail}
        renderRow={(c) => {
          const { owesYou, youOwe } = balanceOf(c);
          return {
            title: c.name,
            detail: [t(TYPE_LABEL[c.type]), c.phone].filter(Boolean).join(" · "),
            value: owesYou > 0 ? fmt(owesYou) : youOwe > 0 ? fmt(youOwe) : null,
            valueDetail:
              owesYou > 0
                ? t("business.receivableFromCustomer")
                : youOwe > 0
                  ? t("business.payableToSupplier")
                  : null,
          };
        }}
        isLoading={isLoading || (owingOnly && customers.isLoading)}
        error={error ?? (owingOnly ? customers.error : null)}
        onRetry={() => {
          void refetch();
          void customers.refetch();
        }}
        empty={
          contacts.length === 0 ? (
            <EmptyState title={t("business.noContacts")} body={t("business.noContactsHint")} />
          ) : (
            <EmptyState
              title={t(
                owingOnly && !search ? "business.nobodyOwes" : "business.noContactsMatch"
              )}
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setOwingOnly(false);
                  }}
                >
                  {t("business.seeAll")}
                </Button>
              }
            />
          )
        }
      />

      <SideSheet
        open={!!detail}
        onOpenChange={(o) => !o && setDetail(null)}
        title={shownDetail?.name ?? ""}
      >
        {shownDetail && shownBalance ? (
          <>
            <SheetBody>
              {shownBalance.owesYou > 0 ? (
                <DetailTotal
                  amount={fmt(shownBalance.owesYou)}
                  status={t("business.receivableFromCustomer")}
                />
              ) : null}
              {shownBalance.youOwe > 0 ? (
                <DetailTotal
                  amount={fmt(shownBalance.youOwe)}
                  status={t("business.payableToSupplier")}
                />
              ) : null}
              {shownBalance.owesYou === 0 && shownBalance.youOwe === 0 ? (
                <p className="text-base">{t("business.noDebt")}</p>
              ) : null}
              <Facts
                items={[
                  [t("business.type"), t(TYPE_LABEL[shownDetail.type])],
                  !!shownDetail.phone && [t("business.phone"), shownDetail.phone],
                  !!shownDetail.email && [t("business.email"), shownDetail.email],
                ]}
              />
              <div className="flex flex-col gap-2">
                {shownDetail.phone ? (
                  <Button
                    variant="outline"
                    render={<a href={`tel:${shownDetail.phone.replace(/[^\d+]/g, "")}`} />}
                  >
                    <Phone aria-hidden />
                    {t("business.call")}
                  </Button>
                ) : null}
                {shownDetail.type !== "supplier" ? (
                  <Button
                    variant="outline"
                    render={
                      <Link href={`/dashboard/business/sales?customer=${shownDetail.id}`} />
                    }
                  >
                    {t("business.viewCustomerSales")}
                  </Button>
                ) : null}
                {shownBalance.owesYou > 0 && shownBalance.youOwe > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPaying(shownDetail);
                      setDetail(null);
                    }}
                  >
                    {t("business.paySupplierDebt")}
                  </Button>
                ) : null}
              </div>
              <Button
                type="button"
                variant="ghost"
                className="-ml-4 text-destructive hover:text-destructive"
                onClick={() => remove(shownDetail)}
              >
                {t("business.removeContact")}
              </Button>
            </SheetBody>
            <SheetActions>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className={
                  shownBalance.owesYou > 0 || shownBalance.youOwe > 0 ? undefined : "flex-1"
                }
                onClick={() => {
                  setEditing(shownDetail);
                  setFormOpen(true);
                  setDetail(null);
                }}
              >
                {t("business.editPurchaseShort")}
              </Button>
              {shownBalance.owesYou > 0 ? (
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    setCollecting(shownDetail);
                    setDetail(null);
                  }}
                >
                  {t("business.recordPayment")}
                </Button>
              ) : shownBalance.youOwe > 0 ? (
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  onClick={() => {
                    setPaying(shownDetail);
                    setDetail(null);
                  }}
                >
                  {t("business.paySupplierDebt")}
                </Button>
              ) : null}
            </SheetActions>
          </>
        ) : null}
      </SideSheet>

      <CustomerDebtSheet contact={collecting} onClose={() => setCollecting(null)} />
      <SupplierDebtSheet contact={paying} onClose={() => setPaying(null)} />

      <ContactSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        contact={editing}
        isSubmitting={isCreating || isUpdating}
        onSubmit={async (values) => {
          try {
            if (editing) {
              await updateContact({ id: editing.id, patch: values });
              toast.success("toast.contactUpdated");
            } else {
              await createContact(values);
              toast.success("toast.contactSaved", { name: values.name });
            }
          } catch (err) {
            toast.errorFrom(err);
            throw err;
          }
        }}
      />
    </ListPage>
  );
}
