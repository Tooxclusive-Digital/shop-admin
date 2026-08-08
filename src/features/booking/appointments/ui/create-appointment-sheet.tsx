"use client";

import { useSession } from "next-auth/react";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

import { z } from "zod";
import { CreateAppointmentFormSchema } from "../schema/appointment.schema";

type CreateAppointmentFormInput = z.input<typeof CreateAppointmentFormSchema>;
type CreateAppointmentFormOutput = z.output<typeof CreateAppointmentFormSchema>;
import {
  useCreateAppointment,
  useAppointmentAvailability,
} from "../hooks/use-appointments";
import { useServices } from "@/features/booking/services/hooks/use-services";

type Props = {
  open: boolean;
  onClose: () => void;
  storeId: string;
};

export function CreateAppointmentSheet({ open, onClose, storeId }: Props) {
  const { data: session } = useSession();
  const createAppointment = useCreateAppointment();
  const { services } = useServices(session, storeId);

  const form = useForm<
    CreateAppointmentFormInput,
    unknown,
    CreateAppointmentFormOutput
  >({
    resolver: zodResolver(CreateAppointmentFormSchema),
    defaultValues: {
      serviceId: "",
      date: "",
      startAt: "",
      guestName: "",
      guestEmail: "",
      guestPhone: "",
      partySize: 1,
      customerNote: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;
  const serviceId = form.watch("serviceId");
  const date = form.watch("date");

  const { slots, isLoading: slotsLoading } = useAppointmentAvailability(session, {
    storeId,
    serviceId: serviceId || null,
    date: date || null,
  });

  const submit = form.handleSubmit(async (values) => {
    await createAppointment({
      storeId,
      serviceId: values.serviceId,
      guestName: values.guestName,
      guestEmail: values.guestEmail,
      guestPhone: values.guestPhone,
      startAt: values.startAt,
      partySize: values.partySize,
      customerNote: values.customerNote,
    });
    form.reset();
    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) {
          form.reset();
          onClose();
        }
      }}
      mode="create"
      title="New appointment"
      description="Book an appointment on behalf of a customer."
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      submitLabel="Create appointment"
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="serviceId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    form.setValue("startAt", "");
                  }}
                >
                  <FormControl>
                    <SelectTrigger disabled={isSubmitting}>
                      <SelectValue placeholder="Select a service" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="date"
                    disabled={isSubmitting || !serviceId}
                    onChange={(e) => {
                      field.onChange(e);
                      form.setValue("startAt", "");
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="startAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Time slot</FormLabel>
                {!serviceId || !date ? (
                  <p className="text-xs text-muted-foreground">
                    Choose a service and date first.
                  </p>
                ) : slotsLoading ? (
                  <p className="text-xs text-muted-foreground">Loading slots…</p>
                ) : slots.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No open slots for this date.
                  </p>
                ) : (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger disabled={isSubmitting}>
                        <SelectValue placeholder="Select a time" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {slots.map((slot) => (
                        <SelectItem key={slot.startAt} value={slot.startAt}>
                          {new Intl.DateTimeFormat("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(slot.startAt))}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="guestName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer name</FormLabel>
                <FormControl>
                  <Input {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="guestEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer email</FormLabel>
                <FormControl>
                  <Input {...field} type="email" disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="guestPhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer phone (optional)</FormLabel>
                <FormControl>
                  <Input {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="partySize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Party size</FormLabel>
                <FormControl>
                  <Input
                    name={field.name}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    value={(field.value as number | undefined) ?? ""}
                    type="number"
                    min={1}
                    disabled={isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customerNote"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Note (optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}
