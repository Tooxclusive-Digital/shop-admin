"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { SectionHeading } from "@/shared/ui/section-heading";
import { Switch } from "@/shared/ui/switch";
import Modal from "@/shared/ui/modal";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { NAV_CONTEXT_KEY } from "@/features/admin-nav/hooks/use-nav-context";

type BookingsSwitch = {
  enabled: boolean;
  inUseCount: number;
  canDisable: boolean;
  inUseReason: string | null;
};

const key = (storeId: string) => ["store-bookings", storeId];

/**
 * Whether this store takes bookings. Bookings are per store: on, the
 * store gets Bookings in its sidebar, booking themes and online booking;
 * a company's shop can stay a shop while its salon takes bookings.
 *
 * Turning off is refused while customers have appointments still to come
 * here; the switch says so before it's touched, as plugins do.
 */
export function StoreBookingsSwitch({ storeId }: { storeId: string }) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [reasonOpen, setReasonOpen] = useState(false);

  const { data } = useQuery({
    queryKey: key(storeId),
    enabled: !!session?.backendTokens?.accessToken && !!storeId,
    queryFn: async (): Promise<BookingsSwitch> => {
      const res = await axios.get(`/api/stores/${storeId}/bookings`);
      return res.data.data ?? res.data;
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (enabled: boolean) => {
      await axios.patch(`/api/stores/${storeId}/bookings`, { enabled });
    },
    onSuccess: (_d, enabled) => {
      toast.success(enabled ? "Bookings turned on" : "Bookings turned off");
      // The sidebar and booking themes follow the switcher's store list;
      // the setup checklist swaps products and shipping for services and
      // availability when any store takes bookings.
      void qc.invalidateQueries({ queryKey: ["accessible-stores"] });
      void qc.invalidateQueries({ queryKey: NAV_CONTEXT_KEY });
      void qc.invalidateQueries({ queryKey: ["subscriptions"] });
      void qc.invalidateQueries({ queryKey: ["onboarding"] });
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err) ?? "Could not change bookings"),
    // Failed or not, show what the store is now rather than what was
    // last loaded.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key(storeId) });
    },
  });

  const enabled = data?.enabled === true;
  const locked = enabled && data?.canDisable === false;

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <SectionHeading>Bookings</SectionHeading>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">This store takes bookings</p>
          <p className="text-xs text-muted-foreground">
            Adds Bookings to the sidebar for this store, booking themes, and
            online booking on its website.
          </p>
        </div>
        {locked ? (
          <button
            type="button"
            onClick={() => setReasonOpen(true)}
            aria-label="Why bookings can't be turned off"
            className="cursor-pointer"
          >
            <Switch checked disabled className="pointer-events-none" />
          </button>
        ) : (
          <Switch
            checked={enabled}
            disabled={!data || isPending}
            onCheckedChange={(v) => mutate(v)}
            aria-label={`Turn bookings ${enabled ? "off" : "on"} for this store`}
          />
        )}
      </div>

      {locked ? (
        <button
          type="button"
          onClick={() => setReasonOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Lock className="size-3" aria-hidden />
          Upcoming appointments, so it can&apos;t be turned off
        </button>
      ) : null}

      {locked ? (
        <Modal
          isOpen={reasonOpen}
          onClose={() => setReasonOpen(false)}
          title="Bookings can't be turned off"
          cancelText="Got it"
        >
          <p className="text-sm leading-relaxed text-muted-foreground">
            {data?.inUseReason}
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
