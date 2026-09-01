"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";

export default function ReactQueryProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // React Query's own default (retry 3x with backoff) applies
            // to every query, including ones that failed with a 4xx —
            // a 404/403/400 is never going to succeed on retry, so this
            // was silently spamming the backend up to 4x per genuinely
            // missing entity (e.g. a notification linking to a deleted
            // order) and delaying isLoading -> isError by several
            // seconds while it worked through the backoff. Only retry
            // for errors that could plausibly be transient (network
            // blips, 5xx) — anything with a 4xx status is permanent.
            retry: (failureCount, error) => {
              const status = (error as any)?.response?.status;
              if (status && status >= 400 && status < 500) return false;
              return failureCount < 3;
            },
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
