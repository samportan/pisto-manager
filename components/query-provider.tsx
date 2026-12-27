"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 10 * 60 * 1000,
            // Two quick tries, then say so: a long silent wait looks like a frozen app.
            retry: 2,
            retryDelay: (attempt) => 600 * (attempt + 1),
            refetchOnWindowFocus: false,
          },
          mutations: {
            // Never hold a sale in memory to send it later without the owner knowing:
            // with no signal it fails at once and the screen says so.
            networkMode: "always",
          },
        },
      })
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
