"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MoreVertical, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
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
import { useQueryClient } from "@tanstack/react-query";
import { fetchVariants } from "../api/product-variants.api";
import { useGenerateLabelsPdf } from "../../barcodes/hooks/use-barcodes";

/**
 * Per-row actions for the products table.
 *
 * Printing labels used to live only at Products → a product → Variants →
 * Variations, which is four levels deep for something a merchant does
 * to a whole product at once. It is the same generatePdf call, reached
 * from where they are already standing.
 */
export function ProductRowActions({
  productId,
  productName,
  canUpdate,
  canDelete,
}: {
  productId: string;
  productName: string;
  canUpdate?: boolean;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const generatePdf = useGenerateLabelsPdf();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [printing, setPrinting] = useState(false);

  /**
   * Variants are fetched on click rather than carried on every table
   * row — the list would otherwise pay for data almost no row uses.
   */
  const printLabels = async () => {
    setPrinting(true);
    try {
      const variants = await fetchVariants(axios, productId);
      const variantIds = variants.map((v) => v.id);

      if (!variantIds.length) {
        toast.info(`${productName} has no variants to label yet.`);
        return;
      }

      const result = await generatePdf.mutateAsync({ variantIds });
      // Popup blockers kill window.open when it lands after an await,
      // so say so rather than failing silently.
      const opened = window.open(result.pdfUrl, "_blank");
      if (!opened) {
        toast.error("Allow pop-ups to open the labels PDF.");
      }
    } catch (e: unknown) {
      const message =
        (e as { response?: { data?: { message?: string } }; message?: string })
          ?.response?.data?.message ??
        (e as { message?: string })?.message ??
        "Failed to generate labels PDF";
      toast.error(message);
    } finally {
      setPrinting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.delete(`/api/catalog/products/${productId}`);
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Product deleted");
    } catch {
      toast.error("Could not delete that product.");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="text-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${productName}`}
            // The row itself navigates to the product, so a click on the
            // menu must not also open it.
            onClick={(e) => e.stopPropagation()}
          >
            {printing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MoreVertical className="size-4" />
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          {canUpdate && (
            <DropdownMenuItem
              onSelect={() => router.push(`/products/${productId}`)}
            >
              <Pencil className="size-4" />
              Edit product
            </DropdownMenuItem>
          )}

          <DropdownMenuItem onSelect={printLabels} disabled={printing}>
            <Printer className="size-4" />
            {printing ? "Preparing…" : "Print labels"}
          </DropdownMenuItem>

          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent onClick={(e) => e.stopPropagation()}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {productName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the product and all of its variants. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
