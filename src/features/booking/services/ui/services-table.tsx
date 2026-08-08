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
import { useServices, useDeleteService } from "../hooks/use-services";
import type { Service } from "../types/service.type";
import { serviceColumns } from "./service-columns";
import { ServiceFormModal } from "./service-form-modal";

export function ServicesTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const { services, isLoading } = useServices(session, activeStoreId);

  const [editing, setEditing] = useState<Service | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Service | null>(null);

  const deleteService = useDeleteService(deleting?.id ?? "");

  const cols = useMemo(
    () =>
      serviceColumns({
        onEdit: (s) => {
          setEditing(s);
          setFormOpen(true);
        },
        onDelete: (s) => setDeleting(s),
      }),
    [],
  );

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
        title="Select a store"
        description="Choose a store to manage its services."
      />
    );
  }

  return (
    <section className="space-y-4 mt-10">
      {services.length === 0 ? (
        <EmptyState
          illustration={{ src: "/illustrations/chilling.svg", alt: "" }}
          title="No services yet"
          description="Add a service so customers can view pricing and book appointments from your storefront."
          primaryAction={{
            label: "New service",
            onClick: () => {
              setEditing(null);
              setFormOpen(true);
            },
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={services}
          showSearch={false}
          toolbarRight={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              New service
            </Button>
          }
          emptyState={{
            title: "No services match this filter",
            description: "Try a different search term.",
          }}
        />
      )}

      {activeStoreId && (
        <ServiceFormModal
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          service={editing}
          storeId={activeStoreId}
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
            <AlertDialogTitle>Delete this service?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.name} will no longer be bookable from your storefront.
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await deleteService();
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
