"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Switch } from "@/shared/ui/switch";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import { isEnterprisePlan } from "@/features/subscription/config/plan-tier";

const key = (storeId: string) => ["store-direct-fulfilment", storeId];

/**
 * Enterprise accounts send paid orders through dispatch: an inventory
 * manager confirms before stock leaves. On, this store's staff can also
 * fulfil an order straight away when its location has the stock, and
 * dispatch stays beside it. Other plans always fulfil directly, so they
 * don't see this.
 */
export function StoreDirectFulfilmentSwitch({ storeId }: { storeId: string }) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const { data: subscription } = useGetMySubscription(session, axios);
  const usesDispatch = isEnterprisePlan(subscription?.plan.name);

  const { data } = useQuery({
    queryKey: key(storeId),
    enabled:
      usesDispatch && !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<{ enabled: boolean }> => {
      const res = await axios.get(`/api/stores/${storeId}/direct-fulfilment`);
      return res.data.data ?? res.data;
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch(`/api/stores/${storeId}/direct-fulfilment`, {
        enabled,
      });
    },
    onSuccess: (_d, enabled) => {
      toast.success(
        enabled
          ? "Orders can now be fulfilled directly"
          : "Orders go through dispatch again",
      );
      void qc.invalidateQueries({ queryKey: key(storeId) });
      void qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) =>
      toast.error(
        getApiErrorMessage(err) ?? "Could not change how orders are fulfilled",
      ),
  });

  if (!usesDispatch) return null;
  const enabled = data?.enabled === true;

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <SectionHeading>Order fulfilment</SectionHeading>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">
            Allow fulfilling orders directly
          </p>
          <p className="text-xs text-muted-foreground">
            Orders go to your inventory manager for dispatch. On, staff can
            also fulfil an order straight away when its location has the
            stock.
          </p>
        </div>
        <Switch
          checked={enabled}
          disabled={!data || isPending}
          onCheckedChange={(v) => mutate(v)}
          aria-label={`${enabled ? "Stop" : "Allow"} fulfilling orders directly at this store`}
        />
      </div>
    </div>
  );
}
