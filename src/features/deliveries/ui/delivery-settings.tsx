"use client";

import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { cn } from "@/lib/utils";
import { Label } from "@/shared/ui/label";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import {
  useDeliveryProof,
  useSetDeliveryProof,
  type DeliveryProof,
} from "../hooks/use-deliveries";

const OPTIONS: { value: DeliveryProof; title: string; detail: string }[] = [
  {
    value: "tap",
    title: "Just tap Delivered",
    detail:
      "Riders tap Delivered when the customer has their order. They can add a photo if they like.",
  },
  {
    value: "photo",
    title: "Take a photo",
    detail:
      "Riders take a photo of the order with the person receiving it before they can mark it delivered.",
  },
  {
    value: "code",
    title: "Customer's code",
    detail:
      "We email the customer a 4-digit code to give the rider. Only works if your customers read their email.",
  },
];

/**
 * Settings › Deliveries: how this store's riders confirm a delivery. Tap
 * by default; a photo or the customer's code for stores that want proof.
 */
export function DeliverySettings() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { permissions } = useAuthPermissions();
  const canEdit = permissions.includes("stores.update");
  const storeId = activeStoreId ?? null;
  const { data, isLoading } = useDeliveryProof(storeId, session, axios);
  const save = useSetDeliveryProof(storeId, axios);
  const mode = data?.mode ?? "tap";

  return (
    <>
      <PageHeader title="Deliveries" />

      {isLoading ? (
        <Loading />
      ) : (
        <div className="mt-6 space-y-10">
          <section className="space-y-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">
                How riders confirm a delivery
              </h2>
              <p className="max-w-xl text-sm text-muted-foreground">
                For this store. A change applies from the next delivery that
                goes out.
              </p>
            </div>
            <RadioGroup
              value={mode}
              onValueChange={(v) =>
                save.mutate(v as DeliveryProof, {
                  onSuccess: () => toast.success("Saved"),
                  onError: (e) => toast.error(getApiErrorMessage(e)),
                })
              }
              disabled={!canEdit || save.isPending}
              className="max-w-xl gap-2"
            >
              {OPTIONS.map((o) => (
                <Label
                  key={o.value}
                  htmlFor={`proof-${o.value}`}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-4 font-normal",
                    mode === o.value && "border-primary ring-1 ring-primary/30",
                  )}
                >
                  <RadioGroupItem
                    value={o.value}
                    id={`proof-${o.value}`}
                    className="mt-0.5"
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-medium">{o.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {o.detail}
                    </span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
          </section>
        </div>
      )}
    </>
  );
}
