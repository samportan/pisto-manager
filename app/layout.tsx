import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { cookies } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import { I18nRoot } from "@/components/i18n-root";
import { QueryProvider } from "@/components/query-provider";
import { SupabaseConnectionLogger } from "@/components/supabase-connection-logger";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  defaultLocale,
  isValidLocale,
  LOCALE_COOKIE,
} from "@/lib/i18n/config";
import "./globals.css";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-family-sans",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-family-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pisto",
    template: "%s — Pisto",
  },
  description: "Personal finance manager",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

async function getInitialLocale() {
  const cookieStore = await cookies();
  const value = cookieStore.get(LOCALE_COOKIE)?.value;
  return value && isValidLocale(value) ? value : defaultLocale;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLocale = await getInitialLocale();

  return (
    <html
      lang={initialLocale}
      className={`${fontSans.variable} ${fontMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-dvh flex flex-col font-sans"
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <I18nRoot initialLocale={initialLocale}>
              <TooltipProvider>
                <SupabaseConnectionLogger />
                {children}
                <Toaster
                  richColors
                  closeButton
                  // Phones: clear the bottom menu and the action bar above it.
                  mobileOffset={{ bottom: "calc(9rem + env(safe-area-inset-bottom))" }}
                />
              </TooltipProvider>
            </I18nRoot>
          </QueryProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
