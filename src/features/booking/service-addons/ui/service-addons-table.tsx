"use client";

import { useState, useCallback, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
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
import { EmptyState } from "@/shared/ui/empty-state";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  useServiceAddons,
  useDeleteServiceAddon,
} from "../hooks/use-service-addons";
import type { ServiceAddon } from "../types/service-addon.type";
import { ServiceAddonsReorderList } from "./service-addons-reorder-list";

export function ServiceAddonsTable({
  onRegisterCreate,
}: {
  /**
   * Hands the create action up to the page header, so the button can sit
   * there for every tab instead of each table floating its own above the
   * list — two buttons doing the same thing, in different places.
   */
  onRegisterCreate?: (fn: () => void) => void;
} = {}) {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { addons, isLoading } = useServiceAddons(session, activeStoreId);

  const [deleting, setDeleting] = useState<ServiceAddon | null>(null);
  const openCreate = useCallback(() => {
    router.push("/bookings/services/addons/new");
  }, [router]);

  useEffect(() => {
    onRegisterCreate?.(openCreate);
  }, [onRegisterCreate, openCreate]);

  const deleteAddon = useDeleteServiceAddon(deleting?.id ?? "");

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to manage its booking add-ons."
      />
    );
  }

  return (
    <section className="space-y-4">
      {addons.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/plant.svg", alt: "" }}
          title="No add-ons yet"
          description="Optional charges guests can select on any booking, e.g. home service fee, transportation."
          primaryAction={{
            label: "New add-on",
            onClick: openCreate,
          }}
        />
      ) : (
        <div className="space-y-4">
          <ServiceAddonsReorderList
            addons={addons}
            onEdit={(a) => router.push(`/bookings/services/addons/${a.id}`)}
            onDelete={(a) => setDeleting(a)}
          />
        </div>
      )}

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this add-on?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} will be removed and will no longer be selectable
              on the storefront booking form.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await deleteAddon();
                setDeleting(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
