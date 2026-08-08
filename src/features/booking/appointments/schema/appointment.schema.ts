import { z } from "zod";

export const CreateAppointmentFormSchema = z.object({
  serviceId: z.string().min(1, "Select a service"),
  date: z.string().min(1, "Select a date"),
  startAt: z.string().min(1, "Select a time slot"),
  resourceId: z.string().min(1, "Select a time slot"),
  customerId: z.string().nullable(),
  guestName: z.string().min(1, "Name is required"),
  guestEmail: z.string().email("Enter a valid email"),
  guestPhone: z.string().optional(),
  partySize: z.coerce.number().int().min(1),
  customerNote: z.string().optional(),
});

export type CreateAppointmentFormValues = z.infer<typeof CreateAppointmentFormSchema>;
