"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { useProductPermissions } from "@/features/products/core/hooks/use-product-permissions";
import { ColourFormDialog } from "./colour-form-dialog";

/**
 * "Add colour" for the Collections & Colours page header, beside where
 * "New collection" sits on the other tab. Owns its dialog, so the header
 * doesn't need to reach into the palette's state.
 */
export function NewColourButton() {
  const { permissions } = useAuthPermissions();
  const { canCreate } = useProductPermissions(permissions);
  const [open, setOpen] = useState(false);

  if (!canCreate) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Add colour
      </Button>
      <ColourFormDialog open={open} onOpenChange={setOpen} editing={null} />
    </>
  );
}
