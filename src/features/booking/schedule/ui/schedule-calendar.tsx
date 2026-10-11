"use client";

import { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  format,
  startOfMonth,
  endOfMonth,
  addMonths,
  subMonths,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isBefore,
  startOfDay,
  getDay,
} from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  List,
  Moon,
  Store,
  UserRound,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import Loading from "@/shared/ui/loading";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useResources } from "@/features/booking/resources/hooks/use-resources";
import {
  useWeeklyHours,
  useDateOverrides,
} from "@/features/booking/resources/hooks/use-availability";
import { useScheduleEvents } from "../hooks/use-schedule-events";
import Link from "next/link";
import { Clock } from "lucide-react";
import { DayDetailDialog } from "./day-detail-dialog";
import { AppointmentDetailSheet } from "@/features/booking/appointments/ui/appointment-detail-sheet";
import { AppointmentsTable } from "@/features/booking/appointments/ui/appointments-table";
import { useAppointments } from "@/features/booking/appointments/hooks/use-appointments";
import type { Appointment } from "@/features/booking/appointments/types/appointment.type";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type ViewMode = "calendar" | "list";

// Soft colored event chips, cycled by appointment status — gives the grid
// life without inventing a palette disconnected from the status meaning
// already used in the appointments table.
const EVENT_CHIP_CLASSES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border border-amber-200",
  confirmed: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  completed: "bg-sky-50 text-sky-800 border border-sky-200",
  cancelled:
    "bg-rose-50 text-rose-800 border border-rose-200 line-through opacity-70",
  no_show: "bg-rose-50 text-rose-800 border border-rose-200",
};
const DEFAULT_CHIP_CLASS =
  "bg-primary/10 text-primary border border-primary/20";

export function ScheduleCalendar() {
  const { data: session, status: authStatus } = useSession();
  const { activeStoreId } = useStoreScope();

  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayDetailOpen, setDayDetailOpen] = useState(false);
  const [viewingAppointmentId, setViewingAppointmentId] = useState<
    string | null
  >(null);

  const { resources, isLoading: resourcesLoading } = useResources(
    session,
    activeStoreId,
  );

  // Always resolve to a concrete resource once resources have loaded — a
  // multi-staff store with no explicit pick still defaults to the first
  // one, rather than silently showing an unscoped (and wrong) calendar.
  const activeResourceId =
    selectedResourceId ?? (resources.length > 0 ? resources[0].id : null);

  const { slots: weeklyHours } = useWeeklyHours(session, activeResourceId);
  const { overrides } = useDateOverrides(session, activeResourceId);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const range = useMemo(
    () => ({
      from: format(monthStart, "yyyy-MM-dd"),
      to: format(monthEnd, "yyyy-MM-dd'T'23:59:59"),
    }),
    [monthStart, monthEnd],
  );

  // The chosen person's bookings, beside their hours and closures: one
  // person's calendar, not the whole store's bookings on their hours.
  const { events, isLoading: eventsLoading } = useScheduleEvents(
    session,
    activeStoreId,
    range,
    activeResourceId,
  );

  const { appointments } = useAppointments(session, activeStoreId, {
    from: range.from,
    to: range.to,
  });

  const viewingAppointment: Appointment | null =
    appointments.find((a) => a.id === viewingAppointmentId) ?? null;

  const handlePrevMonth = () => setCurrentMonth((d) => subMonths(d, 1));
  const handleNextMonth = () => setCurrentMonth((d) => addMonths(d, 1));

  const openDay = (date: Date) => {
    setSelectedDate(date);
    setDayDetailOpen(true);
  };

  if (authStatus === "loading" || resourcesLoading) return <Loading />;

  if (!activeStoreId) {
    return (
      <EmptyState
        icon={<Store />}
        title="Select a store"
        description="Choose a store to view its schedule."
      />
    );
  }

  if (resources.length === 0) {
    return (
      <EmptyState
        icon={<UserRound />}
        title="No staff yet"
        description="Add a staff member in Settings before managing their schedule."
        primaryAction={{
          label: "Go to Staff settings",
          href: "/settings/staff",
        }}
      />
    );
  }

  const renderDays = () => {
    const startDay = getDay(monthStart);
    const totalCells = Math.ceil((daysInMonth.length + startDay) / 7) * 7;

    return Array.from({ length: totalCells }).map((_, index) => {
      const date = new Date(monthStart);
      date.setDate(date.getDate() + (index - startDay));

      const isCurrentMonth = isSameMonth(date, currentMonth);
      const isTodayDay = isToday(date);
      const isPastDay = isBefore(date, startOfDay(new Date()));
      const dateStr = format(date, "yyyy-MM-dd");
      const dayEvents = events.filter(
        (e) => format(new Date(e.startAt), "yyyy-MM-dd") === dateStr,
      );

      const override = overrides.find((o) => o.date === dateStr);
      const defaultSlots = weeklyHours
        .filter((s) => s.dayOfWeek === getDay(date) && s.isActive)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const isClosed = override ? override.isClosed : defaultSlots.length === 0;
      const hoursLabel = override
        ? override.isClosed
          ? null
          : `${override.startTime?.slice(0, 5)}–${override.endTime?.slice(0, 5)}`
        : defaultSlots.length > 0
          ? `${defaultSlots[0].startTime.slice(0, 5)}–${defaultSlots[defaultSlots.length - 1].endTime.slice(0, 5)}`
          : null;

      let baseBg = "bg-card";
      if (isClosed) baseBg = "bg-muted/50";

      return (
        <button
          key={index}
          type="button"
          onClick={() => openDay(date)}
          style={
            isPastDay && isCurrentMonth
              ? {
                  backgroundImage:
                    "repeating-linear-gradient(45deg, hsl(var(--muted-foreground)/0.08) 0px, hsl(var(--muted-foreground)/0.08) 1px, transparent 1px, transparent 7px)",
                }
              : undefined
          }
          className={`group relative p-2 text-sm h-28 md:h-32 flex flex-col items-start text-left rounded-xl transition-all ${
            !isCurrentMonth ? "opacity-40" : ""
          } ${isPastDay ? "text-muted-foreground" : ""} ${baseBg} ${
            isTodayDay
              ? "ring-2 ring-primary ring-offset-1"
              : "ring-1 ring-border hover:ring-primary/40"
          } hover:shadow-sm`}
        >
          <div className="flex w-full items-center justify-between gap-1">
            <div
              className={`flex size-6 items-center justify-center rounded-full text-sm font-semibold ${
                isTodayDay ? "bg-primary text-primary-foreground" : ""
              }`}
            >
              {format(date, "d")}
            </div>
            {isClosed ? (
              <span className="flex items-center gap-1 text-[0.62rem] text-muted-foreground shrink-0">
                <Moon className="size-2.5" />
                Closed
              </span>
            ) : (
              hoursLabel && (
                <span className="text-[0.62rem] text-muted-foreground tabular-nums shrink-0">
                  {hoursLabel}
                </span>
              )
            )}
          </div>
          <div className="mt-1.5 flex-1 w-full space-y-1 overflow-hidden">
            {dayEvents.slice(0, 3).map((e) => (
              <div
                key={e.id}
                role={e.appointmentId ? "button" : undefined}
                tabIndex={e.appointmentId ? 0 : undefined}
                onClick={(ev) => {
                  // Skip the day dialog and go straight to this
                  // appointment's details — stopPropagation so the parent
                  // day-cell button (openDay) doesn't also fire.
                  if (!e.appointmentId) return;
                  ev.stopPropagation();
                  setViewingAppointmentId(e.appointmentId);
                }}
                className={`flex items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[0.68rem] font-medium ${
                  EVENT_CHIP_CLASSES[e.status] ?? DEFAULT_CHIP_CLASS
                } ${e.appointmentId ? "hover:brightness-95" : ""}`}
              >
                <span className="size-1.5 shrink-0 rounded-full bg-current opacity-60" />
                <span className="tabular-nums shrink-0">
                  {format(new Date(e.startAt), "HH:mm")}
                </span>
                <span className="truncate">{e.title}</span>
              </div>
            ))}
            {dayEvents.length > 3 && (
              <div className="text-[0.65rem] text-muted-foreground pl-1">
                +{dayEvents.length - 3} more
              </div>
            )}
          </div>
        </button>
      );
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {viewMode === "calendar" && (
            <h2 className="text-xl font-semibold">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
          )}
          {eventsLoading && viewMode === "calendar" && (
            <Badge variant="secondary" className="text-xs">
              Loading…
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={activeResourceId ?? undefined}
            onValueChange={setSelectedResourceId}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Choose staff" />
            </SelectTrigger>
            <SelectContent>
              {resources.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Hours belong to the person, so they're set on their page. */}
          {activeResourceId ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={`/bookings/services/staff/${activeResourceId}?tab=hours`}
              >
                <Clock className="mr-1 size-4" />
                Working hours
              </Link>
            </Button>
          ) : null}

          <Button
            size="icon"
            variant={viewMode === "calendar" ? "default" : "outline"}
            onClick={() => setViewMode("calendar")}
            aria-label="Calendar view"
          >
            <CalendarDays className="size-4" />
          </Button>
          <Button
            size="icon"
            variant={viewMode === "list" ? "default" : "outline"}
            onClick={() => setViewMode("list")}
            aria-label="List view"
          >
            <List className="size-4" />
          </Button>

          {viewMode === "calendar" && (
            <>
              <Button size="icon" variant="outline" onClick={handlePrevMonth}>
                <ArrowLeft className="size-4" />
              </Button>
              <Button size="icon" variant="outline" onClick={handleNextMonth}>
                <ArrowRight className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      {viewMode === "calendar" ? (
        <>
          <div className="grid grid-cols-7 text-center text-xs font-medium text-muted-foreground">
            {WEEKDAY_LABELS.map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">{renderDays()}</div>
        </>
      ) : (
        <AppointmentsTable />
      )}

      <DayDetailDialog
        open={dayDetailOpen}
        onClose={() => {
          setDayDetailOpen(false);
          setSelectedDate(null);
        }}
        date={selectedDate}
        resourceId={activeResourceId}
        weeklyHours={weeklyHours}
        events={events}
        onViewEvent={(appointmentId) => {
          setViewingAppointmentId(appointmentId);
        }}
      />

      <AppointmentDetailSheet
        open={!!viewingAppointmentId}
        onClose={() => setViewingAppointmentId(null)}
        appointment={viewingAppointment}
      />
    </div>
  );
}
