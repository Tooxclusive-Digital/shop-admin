"use client";

import { CalendarDays, Store } from "lucide-react";
import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import Loading from "@/shared/ui/loading";
import { DataTable } from "@/shared/ui/data-table";
import { EmptyState } from "@/shared/ui/empty-state";
import { FilterChips, type FilterChip } from "@/shared/ui/filter-chips";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAppointments } from "../hooks/use-appointments";
import type { Appointment, AppointmentStatus } from "../types/appointment.type";
import { appointmentColumns } from "./appointment-columns";
import { AppointmentMobileRow } from "./appointment-mobile-row";
import { AppointmentDetailSheet } from "./appointment-detail-sheet";
import { CreateAppointmentSheet } from "./create-appointment-sheet";

type StatusTab = "all" | AppointmentStatus;

const STATUS_CHIPS: FilterChip<StatusTab>[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No-show" },
];

export function AppointmentsTable() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const { appointments, isLoading } = useAppointments(session, activeStoreId, {
    status: statusTab === "all" ? undefined : statusTab,
  });

  // The desktop columns and the phone rows open the same sheet.
  const actions = useMemo(
    () => ({
      onView: (a: Appointment) => {
        setSelected(a);
        setDetailOpen(true);
      },
    }),
    [],
  );
  const cols = useMemo(() => appointmentColumns(actions), [actions]);

  if (authStatus === "loading" || isLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to view its appointments."
      />
    );
  }

  return (
    <section className="space-y-4 mt-10">
      {appointments.length === 0 && statusTab === "all" ? (
        <EmptyState
          icon={<CalendarDays />}
          title="No appointments yet"
          description="Bookings made from your storefront (or created here manually) will show up here."
          primaryAction={{
            label: "New appointment",
            onClick: () => setCreateOpen(true),
          }}
        />
      ) : (
        <DataTable
          columns={cols}
          data={appointments}
          mobileRow={AppointmentMobileRow}
          onRowClick={actions.onView}
          tableMeta={actions}
          showSearch={false}
          toolbarLeft={
            <FilterChips<StatusTab>
              value={statusTab}
              onChange={setStatusTab}
              chips={STATUS_CHIPS}
              wrap
            />
          }
          emptyState={{
            title: "No appointments match this filter",
            description: "Try a different status.",
          }}
        />
      )}

      <AppointmentDetailSheet
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setSelected(null);
        }}
        appointment={selected}
      />

      <CreateAppointmentSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        storeId={activeStoreId}
      />
    </section>
  );
}
