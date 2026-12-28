"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useSetShopOffline } from "../../core/hooks/use-storefront-overrides";

/** Asks before taking the online shop offline, and says what carries on. */
export function ShopOfflineDialog({
  storeId,
  open,
  onOpenChange,
}: {
  storeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const setOffline = useSetShopOffline(session, axios, storeId);

  async function takeOffline() {
    try {
      await setOffline.mutateAsync(true);
      toast.success("Your shop is offline");
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't take your shop offline",
      );
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Take your shop offline?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                Visitors will see &ldquo;We&rsquo;ll be back soon&rdquo;, and
                nobody can order or book online.
              </p>
              <p>
                Your till, payment links, invoices and order tracking keep
                working. Your design and products stay as they are, and you can
                open again at any time.
              </p>
              <p>
                If your shop stays offline for more than a week or two, Google
                may stop showing it.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={setOffline.isPending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={setOffline.isPending}
            onClick={(e) => {
              e.preventDefault(); // stays open until it has worked
              takeOffline();
            }}
          >
            {setOffline.isPending ? "Taking offline…" : "Take offline"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
