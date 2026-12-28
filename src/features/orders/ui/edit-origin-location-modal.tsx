// features/orders/components/edit-origin-location-modal.tsx
"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useGetStoreLocations } from "@/features/inventory/core/hooks/use-inventory";
import { usePersonLocations } from "@/features/location-access/use-person-locations";
import { useUpdateOrderOriginLocation } from "../hooks/use-update-order-customer-shipping";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  currentLocationId?: string | null;
  currentLocationName?: string | null;
};

export function EditOriginLocationModal({
  open,
  onClose,
  orderId,
  currentLocationId,
  currentLocationName,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { data: locations = [], isLoading: locationsLoading } =
    useGetStoreLocations(activeStoreId, session, axios);
  // Only the person's own locations (every one with All locations), plus
  // the order's current one so the select can show it.
  const { mine } = usePersonLocations(
    locations,
    (l: { locationId: string }) => l.locationId,
  );
  const options = useMemo(() => {
    const current = locations.find(
      (l: { locationId: string }) => l.locationId === currentLocationId,
    );
    return current && !mine.includes(current) ? [current, ...mine] : mine;
  }, [locations, mine, currentLocationId]);
  const updateLocation = useUpdateOrderOriginLocation(session, axios);

  const [value, setValue] = useState(currentLocationId ?? "");
  const [error, setError] = useState<string | null>(null);

  const saved = useDone();
  const handleClose = () => {
    saved.clear();
    setValue(currentLocationId ?? "");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!value) {
      setError("Select a location");
      return;
    }

    try {
      await updateLocation.mutateAsync({ orderId, locationId: value });
      saved.show(handleClose);
    } catch (e) {
      setError((e as Error).message ?? "Failed to update location");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) handleClose();
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Edit Fulfillment Location</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {currentLocationName && (
            <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Current location:{" "}
              <span className="font-medium text-foreground">
                {currentLocationName}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>New location</Label>
            <Select
              value={value}
              onValueChange={(v) => {
                setValue(v);
                setError(null);
              }}
              disabled={locationsLoading || updateLocation.isPending}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    locationsLoading ? "Loading locations..." : "Select a location"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {options.map((loc: { locationId: string; name: string }) => (
                  <SelectItem key={loc.locationId} value={loc.locationId}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={updateLocation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            isLoading={updateLocation.isPending}
            busyLabel="Saving"
            doneLabel="Saved"
            isDone={saved.isDone}
          >
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
