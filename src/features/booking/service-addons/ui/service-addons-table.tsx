"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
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
import { useServiceAddons, useDeleteServiceAddon } from "../hooks/use-service-addons";
import type { ServiceAddon } from "../types/service-addon.type";
import { serviceAddonColumns } from "./service-addon-columns";
import { ServiceAddonFormSheet } from "./service-addon-form-sheet";

export function ServiceAddonsTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { addons, isLoading } = useServiceAddons(session, activeStoreId);

  const [editing, setEditing] = useState<ServiceAddon | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<ServiceAddon | null>(null);

  const deleteAddon = useDeleteServiceAddon(deleting?.id ?? "");

  const cols = useMemo(
    () =>
      serviceAddonColumns({
        onEdit: (a) => {
          setEditing(a);
          setFormOpen(true);
        },
        onDelete: (a) => setDeleting(a),
      }),
    [],
  );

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
    <section className="space-y-4 mt-10">
      {addons.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/plant.svg", alt: "" }}
          title="No add-ons yet"
          description="Optional charges guests can select on any booking, e.g. home service fee, transportation."
          primaryAction={{
            label: "New add-on",
            onClick: () => {
              setEditing(null);
              setFormOpen(true);
            },
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={addons}
          showSearch={false}
          toolbarRight={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              New add-on
            </Button>
          }
          emptyState={{
            title: "No add-ons match this filter",
            description: "Try a different search term.",
          }}
        />
      )}

      <ServiceAddonFormSheet
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        addon={editing}
        storeId={activeStoreId}
      />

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
              {deleting?.name} will be removed and will no longer be
              selectable on the storefront booking form.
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
