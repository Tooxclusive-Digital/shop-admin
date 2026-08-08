"use client";

import { useSession } from "next-auth/react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Trash2, Plus } from "lucide-react";
import {
  WeeklyHoursFormSchema,
  type WeeklyHoursFormValues,
} from "../schema/resource.schema";
import { useWeeklyHours, useSetWeeklyHours } from "../hooks/use-availability";

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function WeeklyHoursEditor({ resourceId }: { resourceId: string }) {
  const { data: session } = useSession();
  const { slots, isLoading } = useWeeklyHours(session, resourceId);
  const setWeeklyHours = useSetWeeklyHours(resourceId);

  const form = useForm<WeeklyHoursFormValues>({
    resolver: zodResolver(WeeklyHoursFormSchema),
    values: {
      slots: slots.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime.slice(0, 5),
        endTime: s.endTime.slice(0, 5),
        isActive: s.isActive,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "slots",
  });

  const isSubmitting = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (values) => {
    await setWeeklyHours(values);
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Recurring weekly working hours. Add multiple rows for the same day to
        create split shifts.
      </p>

      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="flex items-center gap-2">
            <select
              className="h-9 rounded-md border px-2 text-sm w-32"
              value={form.watch(`slots.${index}.dayOfWeek`)}
              onChange={(e) =>
                form.setValue(`slots.${index}.dayOfWeek`, Number(e.target.value))
              }
              disabled={isSubmitting}
            >
              {DAY_LABELS.map((label, day) => (
                <option key={day} value={day}>
                  {label}
                </option>
              ))}
            </select>

            <Input
              type="time"
              className="w-28"
              {...form.register(`slots.${index}.startTime`)}
              disabled={isSubmitting}
            />
            <span className="text-muted-foreground text-sm">to</span>
            <Input
              type="time"
              className="w-28"
              {...form.register(`slots.${index}.endTime`)}
              disabled={isSubmitting}
            />

            <Switch
              checked={form.watch(`slots.${index}.isActive`)}
              onCheckedChange={(v) => form.setValue(`slots.${index}.isActive`, v)}
              disabled={isSubmitting}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(index)}
              disabled={isSubmitting}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
      </div>

      {form.formState.errors.slots?.root && (
        <p className="text-sm text-destructive">
          {form.formState.errors.slots.root.message}
        </p>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          append({ dayOfWeek: 1, startTime: "09:00", endTime: "18:00", isActive: true })
        }
        disabled={isSubmitting}
      >
        <Plus className="size-4 mr-1" />
        Add shift
      </Button>

      <div className="flex justify-end pt-2 border-t">
        <Button type="submit" isLoading={isSubmitting}>
          Save hours
        </Button>
      </div>
    </form>
  );
}
