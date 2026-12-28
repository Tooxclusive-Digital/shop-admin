/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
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
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductCountsForTabs } from "@/features/products/core/hooks/use-product-counts";
import { useGetStorePaymentMethods } from "@/features/finance/payments/hooks/use-store-payment-methods";

export function PublishConfirmDialog({
  storeId,
  children,
  open,
  onOpenChange,
  firstTime = false,
}: {
  storeId: string;
  /** The shop has never been open: publishing opens it. */
  firstTime?: boolean;
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const publish = usePublishDraftOverride(session, axios, storeId);

  const { counts: productCounts, isLoading: productsLoading } =
    useProductCountsForTabs(open ? session : null, axios, { storeId });
  const { data: paymentMethods, isLoading: paymentsLoading } =
    useGetStorePaymentMethods(storeId, axios, open);

  const hasNoProducts = !productsLoading && productCounts.all === 0;
  const hasNoPaymentMethod =
    !paymentsLoading &&
    !(paymentMethods ?? []).some((m) => m.isEnabled);
  const showReadinessWarning = hasNoProducts || hasNoPaymentMethod;

  async function handlePublish() {
    try {
      await publish.mutateAsync();
      toast.success(
        firstTime ? "Your shop is open" : "Changes published successfully",
      );
      onOpenChange(false); // ✅ CLOSE DIALOG
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to publish changes");
      // ❌ keep dialog open on error
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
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
            {firstTime ? "Open your shop?" : "Publish changes?"}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              {firstTime
                ? "Visitors will be able to buy and book. Only your own products and services will show: the samples go away."
                : "This will make all saved draft changes live on your site."}
              <br />
              <span className="text-sm text-muted-foreground">
                {firstTime
                  ? "You can keep editing, or take it offline, at any time."
                  : "You can continue editing after publishing."}
              </span>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {showReadinessWarning && (
          <div className="flex animate-in fade-in slide-in-from-top-1 gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 duration-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 animate-pulse" />
            <div>
              <p className="font-medium">Your store may not be ready for visitors</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {hasNoProducts && <li>No products have been added yet.</li>}
                {hasNoPaymentMethod && (
                  <li>No payment method is enabled — customers won&apos;t be able to check out.</li>
                )}
              </ul>
            </div>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={publish.isPending}>
            Cancel
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={publish.isPending}
            onClick={(e) => {
              e.preventDefault(); // ✅ REQUIRED
              handlePublish();
            }}
          >
            {publish.isPending
              ? firstTime
                ? "Opening…"
                : "Publishing…"
              : firstTime
                ? "Open my shop"
                : "Publish"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
