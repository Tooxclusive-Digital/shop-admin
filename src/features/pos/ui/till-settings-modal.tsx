"use client";

import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

type FulfillmentModel = "stock_first" | "payment_first";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Hidden when the person only works at one location. */
  showLocation: boolean;
  /** The store has no location this person works at. */
  noLocation: boolean;
  locations: { locationId: string; name: string }[];
  locationId: string;
  locationsLoading: boolean;
  onLocationChange: (locationId: string) => void;
  tax: { name: string; rateBps: number } | null | undefined;
  taxChoice: "" | "apply" | "none";
  onTaxChange: (choice: "apply" | "none") => void;
  /** Enterprise only: other plans are always Stock First. */
  showOrderType: boolean;
  fulfillmentModel: FulfillmentModel;
  onFulfillmentChange: (model: FulfillmentModel) => void;
};

/**
 * Where the till sells from, its tax and its order type, behind the menu
 * button beside the search, as on the POS app. Changes apply as they're
 * picked, so the modal only needs closing.
 */
export function TillSettingsModal({
  open,
  onClose,
  showLocation,
  noLocation,
  locations,
  locationId,
  locationsLoading,
  onLocationChange,
  tax,
  taxChoice,
  onTaxChange,
  showOrderType,
  fulfillmentModel,
  onFulfillmentChange,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Till settings</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {showLocation && (
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Select
                value={locationId || undefined}
                onValueChange={onLocationChange}
                disabled={locationsLoading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      locationsLoading ? "Loading locations..." : "Location"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.locationId} value={loc.locationId}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {noLocation && (
            <p className="text-sm text-muted-foreground">
              You don&apos;t work at a location in this store.
            </p>
          )}

          <div className="space-y-1.5">
            <Label>Tax</Label>
            <Select
              value={tax && taxChoice ? taxChoice : undefined}
              onValueChange={(v) => onTaxChange(v as "apply" | "none")}
              disabled={!tax}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={tax ? "Add Tax" : "No tax set up"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No tax</SelectItem>
                {tax && (
                  <SelectItem value="apply">
                    Apply {tax.name} ({(tax.rateBps / 100).toFixed(2)}%)
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {showOrderType && (
            <div className="space-y-1.5">
              <Label>Order type</Label>
              <Select
                value={fulfillmentModel}
                onValueChange={(v) =>
                  onFulfillmentChange(v as FulfillmentModel)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Order Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stock_first">Stock First</SelectItem>
                  <SelectItem value="payment_first">Payment First</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button onClick={onClose}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
