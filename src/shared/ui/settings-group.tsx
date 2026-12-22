"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";

/** How wide a settings form gets, so lines stay readable on a big screen. */
export const SETTINGS_WIDTH = "w-full max-w-[1000px]";

/**
 * One set of fields on a settings page: its name and what it's for on the
 * left, the fields on the right (above them on a small screen). Groups are
 * divided by a rule, not boxed.
 */
export function SettingsGroup({
  title,
  description,
  children,
  className,
  stacked = false,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Name above the fields at every width, for a form beside a preview. */
  stacked?: boolean;
}) {
  return (
    <section
      className={cn(
        "grid gap-x-12 gap-y-5 border-t pt-7",
        !stacked && "lg:grid-cols-[240px_minmax(0,1fr)]",
        className,
      )}
    >
      <header>
        <h2 className="text-base font-semibold">{title}</h2>
        {description ? (
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>
      <div className="grid min-w-0 content-start items-start gap-6 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

/** A field's name, where the page doesn't use the form parts. */
export function SettingsLabel(props: React.ComponentProps<typeof Label>) {
  return <Label {...props} className={cn("mt-2 mb-1.5", props.className)} />;
}

/** What a field is for, under it. */
export function SettingsHint({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-[13px] text-muted-foreground", className)}>
      {children}
    </p>
  );
}

/** Switches one under the other, across the whole group. */
export function SwitchRows({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "col-span-full divide-y *:py-4 *:first:pt-0 *:last:pb-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** What a switch does, and the switch. */
export function SwitchRow({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  control,
  children,
}: {
  label: React.ReactNode;
  description?: React.ReactNode;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Instead of the switch, such as one that's locked on. */
  control?: React.ReactNode;
  /** Shown under the row, such as why it's locked. */
  children?: React.ReactNode;
}) {
  const id = React.useId();

  return (
    <div>
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 space-y-1">
          <Label htmlFor={control ? undefined : id} className="leading-5">
            {label}
          </Label>
          {description ? (
            <p
              id={`${id}-description`}
              className="max-w-prose text-[13px] leading-5 text-muted-foreground"
            >
              {description}
            </p>
          ) : null}
        </div>
        {control ?? (
          <Switch
            id={id}
            className="mt-0.5"
            checked={!!checked}
            onCheckedChange={onCheckedChange}
            disabled={disabled}
            aria-describedby={description ? `${id}-description` : undefined}
          />
        )}
      </div>
      {children}
    </div>
  );
}

/** A dropdown for a form field. */
export function OptionField({
  label,
  field,
  options,
  required = true,
  placeholder = "Choose",
  hint,
}: {
  label: string;
  field: { value?: string | null; onChange: (value: string) => void };
  options: readonly { label: string; value: string }[];
  required?: boolean;
  placeholder?: string;
  hint?: React.ReactNode;
}) {
  return (
    <FormItem>
      <FormLabel required={required}>{label}</FormLabel>
      {/* The select reports an empty value as the form fills from what's
          saved: not a choice, so it doesn't clear the field. */}
      <Select
        value={field.value ?? ""}
        onValueChange={(value) => value && field.onChange(value)}
      >
        <FormControl>
          <SelectTrigger size="default" className="w-full">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
        </FormControl>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint ? <SettingsHint>{hint}</SettingsHint> : null}
      <FormMessage />
    </FormItem>
  );
}
