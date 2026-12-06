"use client";

import { useState, type ReactNode } from "react";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";
import { cn } from "@/lib/utils";
import { isHex, type Align, type Spacing } from "../content";

/** A labelled control in the sidebar. */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-medium">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A label on the left, a switch on the right. */
export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

/** One of a few choices, as a row of buttons. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  ariaLabel: string;
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={ariaLabel}
      className="w-full"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          title={o.title}
          aria-label={o.title}
          className="flex-1 text-xs"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function AlignField({
  value,
  onChange,
}: {
  value: Align;
  onChange: (next: Align) => void;
}) {
  return (
    <Field label="Align">
      <Segmented
        ariaLabel="Align"
        value={value}
        onChange={onChange}
        options={[
          {
            value: "left",
            label: <AlignLeft className="size-4" />,
            title: "Left",
          },
          {
            value: "center",
            label: <AlignCenter className="size-4" />,
            title: "Centre",
          },
          {
            value: "right",
            label: <AlignRight className="size-4" />,
            title: "Right",
          },
        ]}
      />
    </Field>
  );
}

export function SpacingField({
  value,
  onChange,
}: {
  value: Spacing;
  onChange: (next: Spacing) => void;
}) {
  return (
    <Field label="Space above and below">
      <Segmented
        ariaLabel="Space above and below"
        value={value}
        onChange={onChange}
        options={[
          { value: "none", label: "None" },
          { value: "small", label: "S" },
          { value: "medium", label: "M" },
          { value: "large", label: "L" },
        ]}
      />
    </Field>
  );
}

/**
 * A colour: the swatch opens the system picker, the box takes a hex code.
 * Empty means "use the email's colour", when `allowEmpty`.
 */
export function ColorField({
  label,
  value,
  onChange,
  fallback,
  allowEmpty = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  /** Shown in the swatch when the value is empty. */
  fallback?: string;
  allowEmpty?: boolean;
}) {
  const [text, setText] = useState(value);
  // Follow the value when it changes from outside (another block picked).
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(value);
  }

  const shown = isHex(value) ? value : (fallback ?? "#ffffff");

  const commit = (raw: string) => {
    const v = raw.trim();
    if (!v && allowEmpty) return onChange("");
    const hex = v.startsWith("#") ? v : `#${v}`;
    if (isHex(hex)) onChange(hex.toLowerCase());
    else setText(value);
  };

  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <label
          className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-md border"
          style={{ background: shown }}
        >
          <input
            type="color"
            value={shown.length === 4 ? expand(shown) : shown}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label={label}
          />
        </label>
        <Input
          value={text}
          placeholder={allowEmpty ? "Email default" : "#000000"}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
          }}
          className="h-9 font-mono text-xs"
        />
      </div>
    </Field>
  );
}

function expand(hex: string) {
  return `#${hex
    .slice(1)
    .split("")
    .map((c) => c + c)
    .join("")}`;
}
