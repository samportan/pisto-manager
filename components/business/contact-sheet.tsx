"use client";

import * as React from "react";

import { FormField, SheetForm, SideSheet } from "@/components/business/sheet-form";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented";
import { useT } from "@/hooks/useTranslations";
import type { Contact, ContactType, NewContact } from "@/lib/db/contacts";

export type ContactFormValues = Omit<NewContact, "user_id" | "organization_id">;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** With a contact it edits it; without one it adds a new one. */
  contact?: Contact | null;
  /** What a new one starts as. */
  defaultType?: ContactType;
  onSubmit: (values: ContactFormValues) => Promise<void>;
  isSubmitting?: boolean;
};

export function ContactSheet({ open, onOpenChange, contact = null, ...rest }: Props) {
  const { t } = useT();
  const [shown, setShown] = React.useState(contact);
  if (open && contact !== shown) setShown(contact);

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      busy={rest.isSubmitting}
      title={t(shown ? "business.editContactTitle" : "business.newContactTitle")}
    >
      <ContactForm
        key={shown?.id ?? "new"}
        contact={shown}
        onClose={() => onOpenChange(false)}
        {...rest}
      />
    </SideSheet>
  );
}

function ContactForm({
  contact,
  defaultType = "customer",
  onSubmit,
  isSubmitting,
  onClose,
}: Pick<Props, "defaultType" | "onSubmit" | "isSubmitting"> & {
  contact: Contact | null;
  onClose: () => void;
}) {
  const { t } = useT();
  const [name, setName] = React.useState(contact?.name ?? "");
  const [type, setType] = React.useState<ContactType>(contact?.type ?? defaultType);
  const [phone, setPhone] = React.useState(contact?.phone ?? "");
  const [email, setEmail] = React.useState(contact?.email ?? "");

  async function handleSubmit() {
    try {
      await onSubmit({
        name: name.trim(),
        type,
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      onClose();
    } catch {
      // Already told; the form stays open with what was typed.
    }
  }

  return (
    <SheetForm
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={t(contact ? "business.saveChanges" : "business.saveContact")}
      isSubmitting={isSubmitting}
    >
      <FormField id="c-name" label={t("business.name")}>
        <Input
          id="c-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder={t("business.contactNamePlaceholder")}
        />
      </FormField>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("business.role")}</p>
        <SegmentedControl
          className="flex md:w-fit"
          label={t("business.role")}
          value={type}
          onChange={setType}
          options={[
            { value: "customer", label: t("business.customer") },
            { value: "supplier", label: t("business.supplier") },
            { value: "both", label: t("business.both") },
          ]}
        />
      </div>
      <FormField id="c-phone" label={t("business.phone")}>
        <Input
          id="c-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t("business.optional")}
        />
      </FormField>
      <FormField id="c-email" label={t("business.email")}>
        <Input
          id="c-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("business.optional")}
        />
      </FormField>
    </SheetForm>
  );
}
