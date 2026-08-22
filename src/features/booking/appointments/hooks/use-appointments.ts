"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";
import { useUpdateMutation } from "@/shared/hooks/use-update-mutation";
import type {
  Appointment,
  AvailableSlot,
  CreateAppointmentPayload,
  UpdateAppointmentStatusPayload,
  UpdateAppointmentPaymentStatusPayload,
} from "../types/appointment.type";

export function useAppointments(
  session: Session | null,
  storeId: string | null,
  opts?: { resourceId?: string; status?: string; from?: string; to?: string },
) {
  const axios = useAxiosAuth();
  const storeKey = storeId ?? "no-store";

  const canFetch = !!session?.backendTokens?.accessToken && !!storeId;

  const q = useQuery<Appointment[]>({
    queryKey: [
      "booking-appointments",
      storeKey,
      opts?.resourceId ?? "all",
      opts?.status ?? "all",
      opts?.from ?? "",
      opts?.to ?? "",
    ],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/appointments", {
        params: {
          storeId,
          resourceId: opts?.resourceId,
          status: opts?.status,
          from: opts?.from,
          to: opts?.to,
        },
      });
      return res.data?.data ?? res.data;
    },
    retry: (failureCount, err) => {
      const code = (err as { response?: { status?: number } })?.response
        ?.status;
      if (code === 401 || code === 403) return false;
      return failureCount < 2;
    },
  });

  return {
    appointments: q.data ?? [],
    isLoading: q.isLoading,
    isFetching: q.isFetching,
    isError: q.isError,
  };
}

export function useAppointmentAvailability(
  session: Session | null,
  params: { storeId: string | null; serviceId: string | null; date: string | null },
) {
  const axios = useAxiosAuth();
  const canFetch =
    !!session?.backendTokens?.accessToken &&
    !!params.storeId &&
    !!params.serviceId &&
    !!params.date;

  const q = useQuery<AvailableSlot[]>({
    queryKey: [
      "booking-appointment-availability",
      params.storeId,
      params.serviceId,
      params.date,
    ],
    enabled: canFetch,
    queryFn: async () => {
      const res = await axios.get("/api/booking/appointments/availability", {
        params: {
          storeId: params.storeId,
          serviceId: params.serviceId,
          date: params.date,
        },
      });
      return res.data?.data ?? res.data;
    },
  });

  return { slots: q.data ?? [], isLoading: q.isLoading };
}

export function useCreateAppointment() {
  const qc = useQueryClient();
  return useCreateMutation<CreateAppointmentPayload>({
    endpoint: "/api/booking/appointments",
    successMessage: "Appointment created",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-appointments"] }),
  });
}

export function useUpdateAppointmentStatus(appointmentId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateAppointmentStatusPayload>({
    endpoint: `/api/booking/appointments/${appointmentId}/status`,
    successMessage: "Appointment updated",
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["booking-appointments"] }),
  });
}

export function useRescheduleAppointment(appointmentId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<{
    startAt: string;
    resourceId?: string;
    force?: boolean;
  }>({
    endpoint: `/api/booking/appointments/${appointmentId}/reschedule`,
    successMessage: "Appointment rescheduled",
    onSuccess: () => {
      // The calendar view reads the same query, so this covers both the
      // old slot being vacated and the new one filling.
      qc.invalidateQueries({ queryKey: ["booking-appointments"] });
    },
  });
}

export function useUpdateAppointmentPaymentStatus(appointmentId: string) {
  const qc = useQueryClient();
  return useUpdateMutation<UpdateAppointmentPaymentStatusPayload>({
    endpoint: `/api/booking/appointments/${appointmentId}/payment-status`,
    successMessage: "Deposit status updated",
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["booking-appointments"] });
      // Marking a deposit received now creates/updates a real order and
      // payment behind the scenes — keep those lists in sync too.
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["billing", "payments", "list"] });
    },
  });
}
