"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
import { useUpdateOrderCustomerShipping } from "../hooks/use-update-order-customer-shipping";

type Props = {
  open: boolean;
  onClose: () => void;
  orderId: string;
  storeId: string | null;
  initialCustomerId?: string;
  /** A till or finished sale only records who it was for: nothing about
   * its delivery changes, and no address step follows. */
  customerOnly?: boolean;
};

export function EditOrderCustomerShippingModal({
  open,
  onClose,
  orderId,
  storeId,
  initialCustomerId = "",
  customerOnly = false,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const [customerId, setCustomerId] = React.useState(initialCustomerId);

  const updateCustomerShipping = useUpdateOrderCustomerShipping(session, axios);

  React.useEffect(() => {
    if (open) {
      setCustomerId(initialCustomerId ?? "");
    }
  }, [open, initialCustomerId]);

  const handleContinue = async () => {
    if (!customerId) return;

    await updateCustomerShipping.mutateAsync({
      orderId,
      customerId,
    });

    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {!customerOnly
              ? "Edit customer & shipping"
              : initialCustomerId
                ? "Change customer"
                : "Add customer"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Customer</Label>
            <AdminCustomerCombobox
              allowAddNew
              storeId={storeId}
              value={customerId}
              onChange={setCustomerId}
              placeholder="Select customer"
              disabled={updateCustomerShipping.isPending}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={updateCustomerShipping.isPending}
          >
            Cancel
          </Button>

          <Button
            type="button"
            disabled={!customerId || updateCustomerShipping.isPending}
            onClick={handleContinue}
          >
            {updateCustomerShipping.isPending
              ? "Saving..."
              : customerOnly
                ? "Save"
                : "Continue"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
