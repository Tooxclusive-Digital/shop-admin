"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { useDone } from "@/shared/hooks/use-done";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Trash2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  DateOverrideFormSchema,
  type DateOverrideFormValues,
} from "../schema/resource.schema";
import {
  useDateOverrides,
  useCreateDateOverride,
  useDeleteDateOverride,
} from "../hooks/use-availability";

export function DateOverridesEditor({ resourceId }: { resourceId: string }) {
  const { data: session } = useSession();
  const { overrides, isLoading } = useDateOverrides(session, resourceId);
  const createOverride = useCreateDateOverride(resourceId);
  const deleteOverride = useDeleteDateOverride(resourceId);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const form = useForm<DateOverrideFormValues>({
    resolver: zodResolver(DateOverrideFormSchema),
    defaultValues: {
      date: "",
      isClosed: true,
      startTime: "",
      endTime: "",
      reason: "",
    },
  });

  const isClosed = form.watch("isClosed");
  const isSubmitting = form.formState.isSubmitting;

  const saved = useDone();
  const submit = form.handleSubmit(async (values) => {
    if (!(await createOverride(values))) return;
    saved.show();
    form.reset({
      date: "",
      isClosed: true,
      startTime: "",
      endTime: "",
      reason: "",
    });
  });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">
          Holidays, closures, or one-off custom hours for a specific date —
          these override the recurring weekly schedule.
        </p>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : overrides.length === 0 ? (
          <p className="text-sm text-muted-foreground">No overrides yet.</p>
        ) : (
          <div className="space-y-2">
            {overrides.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-lg border p-3 text-sm"
              >
                <div>
                  <div className="font-medium">{o.date}</div>
                  <div className="text-xs text-muted-foreground">
                    {o.isClosed
                      ? "Closed"
                      : `Open ${o.startTime?.slice(0, 5)} - ${o.endTime?.slice(0, 5)}`}
                    {o.reason ? ` · ${o.reason}` : ""}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={deletingId === o.id}
                  onClick={async () => {
                    setDeletingId(o.id);
                    await deleteOverride(o.id);
                    setDeletingId(null);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Form {...form}>
        <form onSubmit={submit} className="space-y-3 rounded-lg border p-3">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date</FormLabel>
                <FormControl>
                  <Input {...field} type="date" disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isClosed"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between">
                <FormLabel>Fully closed</FormLabel>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSubmitting}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          {!isClosed && (
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Open from</FormLabel>
                    <FormControl>
                      <Input {...field} type="time" disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Open until</FormLabel>
                    <FormControl>
                      <Input {...field} type="time" disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reason (optional)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Bank holiday"
                    disabled={isSubmitting}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              isLoading={isSubmitting}
              busyLabel="Adding"
              doneLabel="Added"
              isDone={saved.isDone}
              size="sm"
            >
              Add override
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
