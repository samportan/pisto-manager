import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import { Inter, JetBrains_Mono } from "next/font/google";
import { I18nRoot } from "@/components/i18n-root";
import { QueryProvider } from "@/components/query-provider";
import { SupabaseConnectionLogger } from "@/components/supabase-connection-logger";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getMessages } from "@/lib/i18n/get-messages";
import { getRequestLocale } from "@/lib/i18n/page-metadata";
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

export async function generateMetadata(): Promise<Metadata> {
  const { auth } = getMessages(await getRequestLocale());
  return {
    title: { default: "Pisto", template: "%s · Pisto" },
    description: `${auth.brandLine} ${auth.brandNote}`,
    applicationName: "Pisto",
    appleWebApp: { capable: true, title: "Pisto", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f6ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0c121a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLocale = await getRequestLocale();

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
                  closeButton
                  // Phones: clear the bottom menu and the action bar above it.
                  mobileOffset={{
                    bottom: "calc(8.75rem + env(safe-area-inset-bottom))",
                    left: "0.75rem",
                    right: "0.75rem",
                  }}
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
