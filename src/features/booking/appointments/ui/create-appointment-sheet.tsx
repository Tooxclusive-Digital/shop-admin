"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { AdminCustomerCombobox } from "@/shared/ui/customer-combobox";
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
import { useResources } from "@/features/booking/resources/hooks/use-resources";

type Props = {
  open: boolean;
  onClose: () => void;
  storeId: string;
};

export function CreateAppointmentSheet({ open, onClose, storeId }: Props) {
  const { data: session } = useSession();
  const createAppointment = useCreateAppointment();
  const { services } = useServices(session, storeId);
  const { resources } = useResources(session, storeId);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);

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
      resourceId: "",
      customerId: null,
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

  const { slots, isLoading: slotsLoading } = useAppointmentAvailability(
    session,
    {
      storeId,
      serviceId: serviceId || null,
      date: date || null,
    },
  );

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const created = await createAppointment({
      storeId,
      serviceId: values.serviceId,
      resourceId: values.resourceId,
      customerId: values.customerId ?? undefined,
      guestName: values.guestName,
      guestEmail: values.guestEmail,
      guestPhone: values.guestPhone,
      startAt: values.startAt,
      partySize: values.partySize,
      customerNote: values.customerNote,
    });
    if (!created) return;
    saved.show(() => {
      form.reset();
      onClose();
    });
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) {
          saved.clear();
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
      busyLabel="Creating"
      doneLabel="Created"
      isDone={saved.isDone}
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
                    form.setValue("resourceId", "");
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

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date</FormLabel>
                  <Popover
                    open={datePopoverOpen}
                    onOpenChange={setDatePopoverOpen}
                  >
                    <PopoverTrigger
                      asChild
                      disabled={isSubmitting || !serviceId}
                    >
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full justify-between font-normal"
                          disabled={isSubmitting || !serviceId}
                        >
                          <span
                            className={
                              field.value ? "" : "text-muted-foreground"
                            }
                          >
                            {field.value
                              ? format(
                                  new Date(`${field.value}T00:00:00`),
                                  "dd MMM yyyy",
                                )
                              : "Select a date"}
                          </span>
                          <CalendarIcon className="size-4 opacity-60" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          field.value
                            ? new Date(`${field.value}T00:00:00`)
                            : undefined
                        }
                        onSelect={(d) => {
                          field.onChange(d ? format(d, "yyyy-MM-dd") : "");
                          form.setValue("startAt", "");
                          form.setValue("resourceId", "");
                          setDatePopoverOpen(false);
                        }}
                        disabled={{ before: new Date() }}
                      />
                    </PopoverContent>
                  </Popover>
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
                    <p className="text-xs text-muted-foreground">
                      Loading slots…
                    </p>
                  ) : slots.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No open slots for this date.
                    </p>
                  ) : (
                    <Select
                      value={
                        field.value
                          ? `${field.value}|${form.watch("resourceId")}`
                          : ""
                      }
                      onValueChange={(v) => {
                        const [startAt, resourceId] = v.split("|");
                        field.onChange(startAt);
                        form.setValue("resourceId", resourceId);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger disabled={isSubmitting}>
                          <SelectValue placeholder="Select a time" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {slots.map((slot) => {
                          const resourceName = resources.find(
                            (r) => r.id === slot.resourceId,
                          )?.name;
                          const time = new Intl.DateTimeFormat("en-GB", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(slot.startAt));
                          return (
                            <SelectItem
                              key={`${slot.startAt}|${slot.resourceId}`}
                              value={`${slot.startAt}|${slot.resourceId}`}
                            >
                              {time}
                              {resources.length > 1 && resourceName
                                ? ` — ${resourceName}`
                                : ""}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="customerId"
            render={({ field }) => (
              <FormItem>
                <Label>Customer (optional)</Label>
                <FormControl>
                  <AdminCustomerCombobox
                    storeId={storeId}
                    value={field.value ?? ""}
                    onChange={(id) => field.onChange(id || null)}
                    onSelectCustomer={(customer) => {
                      // Same as create-quote: picking a customer always
                      // syncs name/email/phone to that customer's real
                      // record. Clearing back to "No customer" leaves
                      // whatever's typed as-is for a genuine walk-in guest.
                      if (!customer) return;
                      const name =
                        customer.displayName ??
                        [customer.firstName, customer.lastName]
                          .filter(Boolean)
                          .join(" ");
                      form.setValue("guestName", name || "");
                      form.setValue("guestEmail", customer.email ?? "");
                      form.setValue("guestPhone", customer.phone ?? "");
                    }}
                    placeholder="Search customers…"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Link this appointment to an existing customer, or leave blank
                  and just fill in their details below.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="guestName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      disabled={isSubmitting}
                    />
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
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      type="email"
                      disabled={isSubmitting}
                    />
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
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      disabled={isSubmitting}
                    />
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
          </div>

          <FormField
            control={form.control}
            name="customerNote"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Note (optional)</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    rows={3}
                    disabled={isSubmitting}
                  />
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
