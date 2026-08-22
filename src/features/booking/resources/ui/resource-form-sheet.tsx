"use client";

import { useSession } from "next-auth/react";
import { FormSheet } from "@/shared/ui/form-sheet";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Checkbox } from "@/shared/ui/checkbox";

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

import {
  ResourceFormSchema,
  type ResourceFormValues,
} from "../schema/resource.schema";
import { useCreateResource, useUpdateResource } from "../hooks/use-resources";
import type { BookingResourceWithServices } from "../types/resource.type";
import { useServices } from "@/features/booking/services/hooks/use-services";

type Props = {
  open: boolean;
  onClose: () => void;
  resource: BookingResourceWithServices | null; // null = create mode
  storeId: string;
};

const TIMEZONES = ["Africa/Lagos", "Europe/London", "America/New_York", "UTC"];

export function ResourceFormSheet({ open, onClose, resource, storeId }: Props) {
  const { data: session } = useSession();
  const mode = resource ? "edit" : "create";
  const createResource = useCreateResource();
  const updateResource = useUpdateResource(resource?.id ?? "");
  const { services } = useServices(session, storeId);

  const form = useForm<ResourceFormValues>({
    resolver: zodResolver(ResourceFormSchema),
    values: {
      name: resource?.name ?? "",
      role: resource?.role ?? "",
      timezone: resource?.timezone ?? "Africa/Lagos",
      isActive: resource?.isActive ?? true,
      serviceIds: resource?.serviceIds ?? [],
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (values) => {
    if (mode === "create") {
      await createResource({ storeId, ...values });
    } else {
      await updateResource(values);
    }
    onClose();
  });

  return (
    <FormSheet
      open={open}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      mode={mode}
      title={mode === "create" ? "New staff member" : "Edit staff member"}
      description="Who performs your bookable services."
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      isSubmitting={isSubmitting}
      submitLabel={mode === "create" ? "Create" : "Save"}
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Emilia Duncan"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Role (optional)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Bridal Makeup Artist"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Timezone</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger disabled={isSubmitting}>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Working hours and available slots are computed in this
                  timezone.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="serviceIds"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Services performed</FormLabel>
                <p className="text-xs text-muted-foreground mb-2">
                  Leave all unchecked to allow this staff member to perform
                  every service — check specific ones to limit them.
                </p>
                <div className="space-y-2 rounded-lg border p-3 max-h-56 overflow-y-auto">
                  {services.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No services yet — add services first.
                    </p>
                  ) : (
                    services.map((s) => {
                      const checked = (field.value ?? []).includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className="flex items-center gap-2 text-sm cursor-pointer"
                        >
                          <Checkbox
                            checked={checked}
                            disabled={isSubmitting}
                            onCheckedChange={(next) => {
                              const current = field.value ?? [];
                              field.onChange(
                                next
                                  ? [...current, s.id]
                                  : current.filter((id) => id !== s.id),
                              );
                            }}
                          />
                          {s.name}
                        </label>
                      );
                    })
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <FormLabel>Active</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    Off hides them from booking entirely.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={!!field.value}
                    onCheckedChange={field.onChange}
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
