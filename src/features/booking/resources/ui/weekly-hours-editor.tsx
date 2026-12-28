"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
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

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyHoursEditor({
  resourceId,
  onSaved,
}: {
  resourceId: string;
  onSaved?: () => void;
}) {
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

  const { fields, append, remove, replace } = useFieldArray({
    control: form.control,
    name: "slots",
  });

  const isSubmitting = form.formState.isSubmitting;

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    if (!(await setWeeklyHours(values))) return;
    saved.show();
    onSaved?.();
  });

  const [bulkDays, setBulkDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [bulkStart, setBulkStart] = useState("09:00");
  const [bulkEnd, setBulkEnd] = useState("18:00");

  const toggleBulkDay = (day: number) =>
    setBulkDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort(),
    );

  const applyBulkHours = () => {
    if (bulkDays.length === 0 || bulkStart >= bulkEnd) return;
    const kept = form
      .getValues("slots")
      .filter((s) => !bulkDays.includes(s.dayOfWeek));
    const added = bulkDays.map((dayOfWeek) => ({
      dayOfWeek,
      startTime: bulkStart,
      endTime: bulkEnd,
      isActive: true,
    }));
    replace([...kept, ...added].sort((a, b) => a.dayOfWeek - b.dayOfWeek));
  };

  if (isLoading)
    return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-3 rounded-md border bg-muted/30 p-3">
        <p className="text-xs font-medium">
          Quick set (like Google Business hours)
        </p>
        <p className="text-xs text-muted-foreground">
          Pick the days, set one time range, and apply — replaces those
          days&apos; hours below. Keeps applying every week until you change it.
        </p>
        <div className="flex flex-wrap gap-1">
          {DAY_SHORT.map((label, day) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleBulkDay(day)}
              className={`h-8 w-11 rounded-md border text-xs font-medium transition-colors ${
                bulkDays.includes(day)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background hover:bg-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="time"
            className="w-28"
            value={bulkStart}
            onChange={(e) => setBulkStart(e.target.value)}
          />
          <span className="text-muted-foreground text-sm">to</span>
          <Input
            type="time"
            className="w-28"
            value={bulkEnd}
            onChange={(e) => setBulkEnd(e.target.value)}
          />
          <Button type="button" size="sm" onClick={applyBulkHours}>
            Apply to selected days
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Recurring weekly working hours. Add multiple rows for the same day to
        create split shifts, or fine-tune below.
      </p>

      <div className="space-y-2">
        {fields.map((field, index) => (
          <div key={field.id} className="flex items-center gap-2">
            <select
              className="h-9 rounded-md border px-2 text-sm w-32"
              value={form.watch(`slots.${index}.dayOfWeek`)}
              onChange={(e) =>
                form.setValue(
                  `slots.${index}.dayOfWeek`,
                  Number(e.target.value),
                )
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
              onCheckedChange={(v) =>
                form.setValue(`slots.${index}.isActive`, v)
              }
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
          append({
            dayOfWeek: 1,
            startTime: "09:00",
            endTime: "18:00",
            isActive: true,
          })
        }
        disabled={isSubmitting}
      >
        <Plus className="size-4 mr-1" />
        Add shift
      </Button>

      <div className="flex justify-end pt-2 border-t">
        <Button
          type="submit"
          isLoading={isSubmitting}
          busyLabel="Saving"
          doneLabel="Saved"
          isDone={saved.isDone}
        >
          Save hours
        </Button>
      </div>
    </form>
  );
}
