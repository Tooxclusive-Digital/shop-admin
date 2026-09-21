"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSalesView } from "@/features/admin-nav/hooks/use-sales-view";

/**
 * POS is the screen sales view exists to open — it isn't a
 * standalone page a merchant navigates to independently, so reaching it
 * with sales view off (a stale bookmark, a shared link, typing the URL)
 * bounces back to Overview instead of rendering the till. Turning sales
 * view on from here would be the wrong fix: the merchant didn't ask for
 * it, they landed on a URL.
 */
export function SalesTransactionGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { salesView } = useSalesView();
  const router = useRouter();

  useEffect(() => {
    if (!salesView) router.replace("/dashboard");
  }, [salesView, router]);

  if (!salesView) return null;
  return <>{children}</>;
}
