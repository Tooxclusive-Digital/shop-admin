"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  useDeliveryProof,
  useSetDeliveryProof,
  type DeliveryProof,
} from "../hooks/use-deliveries";

const OPTIONS: { value: DeliveryProof; label: string }[] = [
  { value: "tap", label: "Tap Delivered" },
  { value: "photo", label: "Take a photo" },
  { value: "code", label: "Customer's code" },
];

/**
 * How one store's riders confirm a delivery, on the Deliveries plugin's
 * store list (it was Settings › Deliveries). Tap unless the store picks
 * otherwise; a change applies from the next delivery that goes out.
 */
export function DeliveryProofSelect({
  storeId,
  storeName,
  disabled,
}: {
  storeId: string;
  storeName: string;
  disabled?: boolean;
}) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { permissions } = useAuthPermissions();
  const canEdit = permissions.includes("stores.update");
  const { data } = useDeliveryProof(storeId, session, axios);
  const save = useSetDeliveryProof(storeId, axios);
  const mode = data?.mode ?? "tap";

  return (
    <Select
      value={mode}
      onValueChange={(v) => {
        const option = OPTIONS.find((o) => o.value === v);
        save.mutate(v as DeliveryProof, {
          onSuccess: () =>
            toast.success(
              `${storeName}: riders confirm with ${option?.label.toLowerCase()}`,
            ),
          onError: (e) => toast.error(getApiErrorMessage(e)),
        });
      }}
      disabled={disabled || !canEdit || save.isPending || !data}
    >
      <SelectTrigger
        className="h-9 w-40"
        aria-label={`${storeName}: how riders confirm a delivery`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {OPTIONS.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
