/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { usePublishDraftOverride } from "../../core/hooks/use-storefront-overrides";
import { useDone } from "@/shared/hooks/use-done";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductCountsForTabs } from "@/features/products/core/hooks/use-product-counts";
import { useGetStorePaymentMethods } from "@/features/finance/payments/hooks/use-store-payment-methods";

export function PublishConfirmDialog({
  storeId,
  children,
  open,
  onOpenChange,
  firstTime = false,
  onPublished,
}: {
  storeId: string;
  /** The shop has never been open: publishing opens it. */
  firstTime?: boolean;
  /** Once it is live and the dialog has closed. */
  onPublished?: () => void;
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const publish = usePublishDraftOverride(session, axios, storeId);
  const published = useDone();
  // Opening the shop ends its first time; the button keeps its words until
  // the dialog closes.
  const [startedFirst, setStartedFirst] = React.useState(firstTime);
  const busy = publish.isPending || published.isDone;
  const wasFirst = busy ? startedFirst : firstTime;

  const changeOpen = (next: boolean) => {
    if (!next) published.clear();
    onOpenChange(next);
  };

  const { counts: productCounts, isLoading: productsLoading } =
    useProductCountsForTabs(open ? session : null, axios, { storeId });
  const { data: paymentMethods, isLoading: paymentsLoading } =
    useGetStorePaymentMethods(storeId, axios, open);

  const hasNoProducts = !productsLoading && productCounts.all === 0;
  const hasNoPaymentMethod =
    !paymentsLoading && !(paymentMethods ?? []).some((m) => m.isEnabled);
  const showReadinessWarning = hasNoProducts || hasNoPaymentMethod;

  async function handlePublish() {
    setStartedFirst(firstTime);
    try {
      await publish.mutateAsync();
      published.show(() => {
        onOpenChange(false);
        onPublished?.();
      });
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to publish changes");
      // ❌ keep dialog open on error
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        {children ?? (
          <Button
            size="sm"
            disabled={publish.isPending}
            className="transition-transform hover:scale-105 active:scale-95"
          >
            Publish
          </Button>
        )}
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {wasFirst ? "Open your shop?" : "Publish changes?"}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              {wasFirst
                ? "Visitors will be able to buy and book. Only your own products and services will show: the samples go away."
                : "Shoppers will see everything you have changed."}
              <br />
              <span className="text-sm text-muted-foreground">
                {wasFirst
                  ? "You can keep editing, or take it offline, at any time."
                  : "You can keep changing things after."}
              </span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {showReadinessWarning && (
          <div className="flex animate-in fade-in slide-in-from-top-1 gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 duration-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 animate-pulse" />
            <div>
              <p className="font-medium">
                Your store may not be ready for visitors
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {hasNoProducts && <li>No products have been added yet.</li>}
                {hasNoPaymentMethod && (
                  <li>
                    No payment method is enabled — customers won&apos;t be able
                    to check out.
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={publish.isPending}>
            Cancel
          </AlertDialogCancel>

          {/* Not AlertDialogAction, which closes at once: this shows how it
              went first. */}
          <Button
            onClick={handlePublish}
            isLoading={publish.isPending}
            busyLabel={wasFirst ? "Opening" : "Publishing"}
            doneLabel={wasFirst ? "Your shop is open" : "Published"}
            isDone={published.isDone}
          >
            {wasFirst ? "Open my shop" : "Publish"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
