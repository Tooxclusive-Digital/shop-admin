"use client";

import { CalendarOff } from "lucide-react";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import { Switch } from "@/shared/ui/switch";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { BookingLocationForm } from "@/features/booking/locations/ui/booking-location-form";
import {
  useGetMerchantApprovalEnabled,
  useSetMerchantApprovalEnabled,
} from "@/features/booking/schedule/hooks/use-merchant-approval-enabled";

function ApprovalSetting() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: enabled = false, isLoading } = useGetMerchantApprovalEnabled(
    session,
    axios,
  );
  const setEnabled = useSetMerchantApprovalEnabled(session, axios);

  return (
    <label className="flex max-w-xl cursor-pointer items-start justify-between gap-6 rounded-lg border p-4">
      <span className="space-y-1">
        <span className="block text-sm font-medium">Require approval</span>
        <span className="block text-sm text-muted-foreground">
          Bookings confirm automatically when a time is free. Turn this on to
          accept or decline each request yourself first. Applies to all your
          stores.
        </span>
      </span>
      <Switch
        checked={enabled}
        disabled={isLoading || setEnabled.isPending}
        onCheckedChange={(checked) => setEnabled.mutate(checked)}
      />
    </label>
  );
}

/**
 * Settings › Bookings: the things set once for how bookings work, which
 * used to crowd Schedule's header. Whether you approve each booking, and
 * where bookings take place.
 */
export function BookingSettings() {
  const { bookingsEnabled, isLoading } = useBookingsEnabled();

  if (isLoading) return <Loading />;

  return (
    <>
      <PageHeader
        title="Bookings"
        description="Whether you approve bookings, and where this store's bookings take place."
      />

      {!bookingsEnabled ? (
        <EmptyState
          icon={<CalendarOff />}
          title="This store doesn't take bookings"
          description="Turn on bookings for the store in Settings › Stores to set these."
        />
      ) : (
        <div className="mt-6 space-y-10">
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Approval</h2>
            <ApprovalSetting />
          </section>

          <section className="space-y-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Location</h2>
              <p className="max-w-xl text-sm text-muted-foreground">
                Where your bookings take place. This address is on the calendar
                invite customers receive, and on your booking theme&apos;s Visit
                page.
              </p>
            </div>
            <BookingLocationForm />
          </section>
        </div>
      )}
    </>
  );
}
