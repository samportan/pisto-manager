import type { Metadata } from "next";
import { cookies } from "next/headers";

import { defaultLocale, isValidLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { getMessages, type Messages } from "@/lib/i18n/get-messages";

export async function getRequestLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return value && isValidLocale(value) ? value : defaultLocale;
}

/** Tab titles in the reader's language. */
export function pageTitle(pick: (messages: Messages) => string) {
  return async function generateMetadata(): Promise<Metadata> {
    return { title: pick(getMessages(await getRequestLocale())) };
  };
}
