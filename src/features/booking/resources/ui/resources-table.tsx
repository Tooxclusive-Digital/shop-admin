"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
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
import { useResources, useDeleteResource } from "../hooks/use-resources";
import type { BookingResource } from "../types/resource.type";
import { resourceColumns } from "./resource-columns";

export function ResourcesTable() {
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { resources, isLoading } = useResources(session, activeStoreId);

  const [deleting, setDeleting] = useState<BookingResource | null>(null);

  const deleteResource = useDeleteResource(deleting?.id ?? "");

  const cols = useMemo(
    () =>
      resourceColumns({
        onEdit: (r) => router.push(`/bookings/services/staff/${r.id}`),
        onDelete: (r) => setDeleting(r),
      }),
    [router],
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
          illustration={{ src: "/illustrations/selfie.svg", alt: "" }}
          title="No staff yet"
          description="Add the people who perform your bookable services."
          primaryAction={{
            label: "New staff member",
            onClick: () => router.push("/bookings/services/staff/new"),
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={resources}
          showSearch={false}
          emptyState={{
            title: "No staff match this filter",
            description: "Try a different search term.",
          }}
        />
      )}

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
              {deleting?.name} will no longer be bookable. Existing appointments
              are not affected.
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
