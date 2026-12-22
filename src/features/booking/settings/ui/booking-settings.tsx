"use client";

import { CalendarOff } from "lucide-react";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import { EmptyState } from "@/shared/ui/empty-state";
import Loading from "@/shared/ui/loading";
import {
  SETTINGS_WIDTH,
  SettingsGroup,
  SwitchRow,
  SwitchRows,
} from "@/shared/ui/settings-group";
import { cn } from "@/lib/utils";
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
    <SettingsGroup
      title="Approval"
      description="For all your stores. Saved as soon as you change it."
    >
      <SwitchRows>
        <SwitchRow
          label="Approve each booking yourself"
          description="Off, a booking is confirmed straight away when the time is free. On, you accept or decline each request first."
          checked={enabled}
          disabled={isLoading || setEnabled.isPending}
          onCheckedChange={(checked) => setEnabled.mutate(checked)}
        />
      </SwitchRows>
    </SettingsGroup>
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
      <PageHeader title="Bookings" />

      {!bookingsEnabled ? (
        <EmptyState
          icon={<CalendarOff />}
          title="This store doesn't take bookings"
          description="Turn on bookings for the store in Settings › Stores to set these."
        />
      ) : (
        <div className={cn(SETTINGS_WIDTH, "mt-6 space-y-9 pb-6")}>
          <ApprovalSetting />
          <BookingLocationForm />
        </div>
      )}
    </>
  );
}
