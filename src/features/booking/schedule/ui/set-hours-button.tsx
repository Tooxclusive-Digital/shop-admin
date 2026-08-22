"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Settings2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useResources } from "@/features/booking/resources/hooks/use-resources";
import { AvailabilitySheet } from "@/features/booking/resources/ui/availability-sheet";
import { useStoreScope } from "@/lib/providers/store-scope-provider";

export function SetHoursButton({ resourceId }: { resourceId: string | null }) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { resources } = useResources(session, activeStoreId);
  const [open, setOpen] = useState(false);

  const resource = resources.find((r) => r.id === resourceId) ?? null;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={!resource}
        onClick={() => setOpen(true)}
      >
        <Settings2 className="size-4 mr-1" />
        Set hours
      </Button>
      <AvailabilitySheet
        open={open}
        onClose={() => setOpen(false)}
        resource={resource}
      />
    </>
  );
}
