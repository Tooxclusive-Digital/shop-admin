"use client";

import { useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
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
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "@/features/products/core/hooks/use-product-permissions";
import {
  useBulkCreateColors,
  useColors,
  useDeleteColor,
} from "../hooks/use-colors";
import { STARTER_PALETTE } from "../data/starter-palette";
import { ColourFormDialog } from "./colour-form-dialog";
import { Swatch } from "./colour-picker-field";
import type { ProductColorWithUsage } from "../types/color.type";

export function ColourPaletteClient() {
  const { permissions, status } = useAuthPermissions();
  const { canCreate, canUpdate, canDelete } =
    useProductPermissions(permissions);

  const { data: colors, isLoading } = useColors();
  const bulkCreate = useBulkCreateColors();
  const remove = useDeleteColor();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductColorWithUsage | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<ProductColorWithUsage | null>(null);

  if (status === "loading" || isLoading) return <Loading />;

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (colour: ProductColorWithUsage) => {
    if (!canUpdate) return;
    setEditing(colour);
    setFormOpen(true);
  };

  if (!colors?.length) {
    return (
      <>
        <EmptyState
          illustration={{ src: "/illustrations/unboxing.svg", alt: "" }}
          title="No colours yet"
          description="Define the colours you sell once, and pick them on every product. Your storefront shows exactly the shade you choose instead of guessing from the name."
          primaryAction={
            canCreate ? { label: "Add colour", onClick: openAdd } : undefined
          }
          secondaryAction={
            canCreate
              ? {
                  label: bulkCreate.isPending
                    ? "Adding…"
                    : "Start with our standard colours",
                  onClick: () => bulkCreate.mutate(STARTER_PALETTE),
                }
              : undefined
          }
        />
        <ColourFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={editing}
        />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {colors.length} colour{colors.length === 1 ? "" : "s"}. Editing one
          updates every product using it.
        </p>
        <div className="flex items-center gap-2">
          {canCreate && colors.length < STARTER_PALETTE.length && (
            <Button
              variant="outline"
              onClick={() => bulkCreate.mutate(STARTER_PALETTE)}
              disabled={bulkCreate.isPending}
            >
              <Sparkles className="size-4" />
              Add standard colours
            </Button>
          )}
          {canCreate && (
            <Button onClick={openAdd}>
              <Plus className="size-4" />
              Add colour
            </Button>
          )}
        </div>
      </div>

      {/* A grid rather than a table: colour is the content, and seeing
          the palette together is how a merchant spots two greys they
          meant to be one. flex-wrap from the start — a fixed-size
          swatch in a non-wrapping row gets compressed, not wrapped. */}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {colors.map((colour) => (
          <li
            key={colour.id}
            className="flex items-center gap-3 rounded-lg border border-border bg-background p-3"
          >
            <Swatch hex={colour.hex} size="lg" />

            <button
              type="button"
              onClick={() => openEdit(colour)}
              disabled={!canUpdate}
              className="min-w-0 flex-1 text-left disabled:cursor-default"
            >
              <span className="block truncate text-sm font-medium">
                {colour.name}
              </span>
              <span className="block font-mono text-xs text-muted-foreground">
                {colour.hex}
                {colour.usageCount > 0 && (
                  <> · used {colour.usageCount}×</>
                )}
              </span>
            </button>

            {canDelete && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPendingDelete(colour)}
                aria-label={`Delete ${colour.name}`}
              >
                <Trash2 className="size-4 text-muted-foreground" />
              </Button>
            )}
          </li>
        ))}
      </ul>

      <ColourFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
      />

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {pendingDelete?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.usageCount
                ? `${pendingDelete.usageCount} product option${
                    pendingDelete.usageCount === 1 ? "" : "s"
                  } use this colour. They'll keep working, but the swatch falls back to a guess from the name.`
                : "This colour isn't used by any product yet."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) remove.mutate(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
