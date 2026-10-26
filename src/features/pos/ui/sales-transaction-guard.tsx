"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useSalesView } from "@/features/admin-nav/hooks/use-sales-view";

/**
 * POS is the screen sales view exists to open — it isn't a
 * standalone page a merchant navigates to independently, so reaching it
 * with sales view off (a stale bookmark, a shared link, typing the URL)
 * bounces back to Overview instead of rendering the till. Turning sales
 * view on from here would be the wrong fix: the merchant didn't ask for
 * it, they landed on a URL.
 *
 * It waits until the page has loaded in the browser before deciding.
 * Sales view lives in localStorage, which the server render (and so the
 * hydration render) can't see, so it reads as off for that first pass;
 * redirecting on it sent every reload of the till to Overview.
 */
const noSubscribe = () => () => {};

export function SalesTransactionGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { salesView } = useSalesView();
  const router = useRouter();
  // false on the server and during hydration, true once in the browser:
  // the same pass in which salesView switches to its stored value.
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (inBrowser && !salesView) router.replace("/dashboard");
  }, [inBrowser, salesView, router]);

  if (!inBrowser || !salesView) return null;
  return <>{children}</>;
}
