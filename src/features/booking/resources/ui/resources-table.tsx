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
import { useResources, useDeleteResource, useResource } from "../hooks/use-resources";
import type { BookingResource } from "../types/resource.type";
import { resourceColumns } from "./resource-columns";
import { ResourceFormSheet } from "./resource-form-sheet";
import { AvailabilitySheet } from "./availability-sheet";

export function ResourcesTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { resources, isLoading } = useResources(session, activeStoreId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<BookingResource | null>(null);
  const [availabilityFor, setAvailabilityFor] = useState<BookingResource | null>(null);

  const { resource: editingResource } = useResource(session, editingId);
  const deleteResource = useDeleteResource(deleting?.id ?? "");

  const cols = useMemo(
    () =>
      resourceColumns({
        onEdit: (r) => {
          setEditingId(r.id);
          setFormOpen(true);
        },
        onDelete: (r) => setDeleting(r),
        onManageAvailability: (r) => setAvailabilityFor(r),
      }),
    [],
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to manage its staff."
      />
    );
  }

  return (
    <section className="space-y-4 mt-10">
      {resources.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
          title="No staff yet"
          description="Add the people who perform your bookable services."
          primaryAction={{
            label: "New staff member",
            onClick: () => {
              setEditingId(null);
              setFormOpen(true);
            },
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={resources}
          showSearch={false}
          toolbarRight={
            <Button
              onClick={() => {
                setEditingId(null);
                setFormOpen(true);
              }}
            >
              New staff member
            </Button>
          }
          emptyState={{
            title: "No staff match this filter",
            description: "Try a different search term.",
          }}
        />
      )}

      <ResourceFormSheet
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
        }}
        resource={editingId ? editingResource : null}
        storeId={activeStoreId}
      />

      <AvailabilitySheet
        open={!!availabilityFor}
        onClose={() => setAvailabilityFor(null)}
        resource={availabilityFor}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this staff member?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} will no longer be bookable. Existing appointments are
              not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await deleteResource();
                setDeleting(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Yes, remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
