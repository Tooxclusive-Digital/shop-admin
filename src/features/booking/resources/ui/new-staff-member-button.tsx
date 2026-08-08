"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ResourceFormSheet } from "./resource-form-sheet";

// Self-contained header action — owns its own open state so it can be
// dropped into any PageHeader without the parent page needing to lift
// state up into a client component.
export function NewStaffMemberButton() {
  const { activeStoreId } = useStoreScope();
  const [open, setOpen] = useState(false);

  if (!activeStoreId) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>New staff member</Button>
      <ResourceFormSheet
        open={open}
        onClose={() => setOpen(false)}
        resource={null}
        storeId={activeStoreId}
      />
    </>
  );
}
