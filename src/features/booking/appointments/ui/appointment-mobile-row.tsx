"use client";

import { Button } from "@/shared/ui/button";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import type { Appointment } from "../types/appointment.type";
import {
  appointmentPrice,
  AppointmentStatusBadge,
  formatDateTime,
} from "./appointment-columns";

/** An appointment on a phone: who and when, then its price and status. */
export function AppointmentMobileRow({
  row,
  table,
}: DataTableMobileRowProps<Appointment>) {
  const a = row.original;
  const { onView } = (table.options.meta ?? {}) as {
    onView?: (appointment: Appointment) => void;
  };
  const deposit = a.depositMinor ? appointmentPrice(a, a.depositMinor) : null;

  return (
    <MobileListRow
      onClick={onView && (() => onView(a))}
      title={a.guestName}
      lines={[
        formatDateTime(a.startAt),
        a.guestEmail,
        deposit && `Deposit ${deposit}`,
      ]}
      amount={appointmentPrice(a, a.priceMinor)}
      status={<AppointmentStatusBadge a={a} />}
      actions={
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          onClick={() => onView?.(a)}
        >
          View
        </Button>
      }
    />
  );
}
