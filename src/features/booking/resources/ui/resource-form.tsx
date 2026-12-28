"use client";

import { useEffect, useState } from "react";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { FormActionBar } from "@/shared/ui/form-action-bar";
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
import type { MediaRow } from "@/features/booking/services/hooks/use-media-row-upload";
import { StaffPhotoUpload } from "./staff-photo-upload";

type Props = {
  resource: BookingResourceWithServices | null; // null = create mode
  storeId: string;
};

const TIMEZONES = ["Africa/Lagos", "Europe/London", "America/New_York", "UTC"];

const LIST_HREF = "/bookings/services?tab=staff";

/** Submitted from the page header, the way the service form is. */
export const RESOURCE_FORM_ID = "resource-form";

/**
 * A staff member's fields, on a page rather than in a slide-over.
 *
 * Matches the services section beside it: a record with its own identity
 * gets a URL that can be linked to and reloaded.
 */
export function ResourceForm({
  resource,
  storeId,
  onSubmittingChange,
}: Props & { onSubmittingChange?: (isSubmitting: boolean) => void }) {
  const router = useRouter();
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

  // Their photo, with its URL for the preview. Sent only once changed
  // here, so a photo whose URL didn't load can't be cleared by saving.
  const [photo, setPhoto] = useState<MediaRow | null>(
    resource?.avatarMediaId && resource.avatarUrl
      ? { id: resource.avatarMediaId, url: resource.avatarUrl }
      : null,
  );
  const [photoChanged, setPhotoChanged] = useState(false);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    const done = await (mode === "create"
      ? createResource({
          storeId,
          ...values,
          avatarMediaId: photo?.id,
        })
      : updateResource({
          ...values,
          ...(photoChanged ? { avatarMediaId: photo?.id ?? null } : {}),
        }));
    if (done) saved.leave(() => router.push(LIST_HREF));
  });

  return (
    <Form {...form}>
      <form
        id={RESOURCE_FORM_ID}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <FormLabel>Photo</FormLabel>
            <StaffPhotoUpload
              photo={photo}
              onChange={(next) => {
                setPhoto(next);
                setPhotoChanged(true);
              }}
              disabled={isSubmitting}
            />
          </div>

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
      </form>

      {/* Pinned rather than at the end of the scroll: a merchant who
          changes the first field should not travel to the bottom to
          commit it. */}
      <FormActionBar>
        <Button
          type="submit"
          form={RESOURCE_FORM_ID}
          isLoading={isSubmitting}
          busyLabel={mode === "create" ? "Creating" : "Saving"}
          doneLabel={mode === "create" ? "Created" : "Saved"}
          isDone={saved.isDone}
        >
          {mode === "create" ? "Create staff member" : "Save changes"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={() => router.push(LIST_HREF)}
        >
          Cancel
        </Button>
      </FormActionBar>
    </Form>
  );
}
