"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { CreateAppointmentSheet } from "./create-appointment-sheet";

// Self-contained header action — owns its own open state so it can be
// dropped into any PageHeader without the parent page needing to lift
// state up into a client component.
export function NewAppointmentButton() {
  const { activeStoreId } = useStoreScope();
  const [open, setOpen] = useState(false);

  if (!activeStoreId) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>New appointment</Button>
      <CreateAppointmentSheet
        open={open}
        onClose={() => setOpen(false)}
        storeId={activeStoreId}
      />
    </>
  );
}
