import { z } from "zod";

export const ResourceFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  role: z.string().optional(),
  timezone: z.string().min(1, "Timezone is required"),
  isActive: z.boolean(),
  serviceIds: z.array(z.string()).optional(),
});

export type ResourceFormValues = z.infer<typeof ResourceFormSchema>;

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const WeeklyHoursFormSchema = z.object({
  slots: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(TIME_RE, "Use HH:mm format"),
        endTime: z.string().regex(TIME_RE, "Use HH:mm format"),
        isActive: z.boolean(),
      }),
    )
    .refine((slots) => slots.every((s) => s.startTime < s.endTime), {
      message: "Start time must be before end time",
    }),
});

export type WeeklyHoursFormValues = z.infer<typeof WeeklyHoursFormSchema>;

export const DateOverrideFormSchema = z
  .object({
    date: z.string().min(1, "Date is required"),
    isClosed: z.boolean(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    reason: z.string().optional(),
  })
  .refine(
    (data) => data.isClosed || (!!data.startTime && !!data.endTime),
    {
      message: "Start and end time are required for a custom open day",
      path: ["startTime"],
    },
  );

export type DateOverrideFormValues = z.infer<typeof DateOverrideFormSchema>;
