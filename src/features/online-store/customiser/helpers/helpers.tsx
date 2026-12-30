/* eslint-disable @typescript-eslint/no-explicit-any */
import { cn } from "@/lib/utils";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import React from "react";
import { ChevronDown } from "lucide-react";
import { useEditing } from "../context/editing-context";

/** What few shops change: there when it is wanted, out of the way until. */
export function MoreOptions({
  label = "More options",
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  return (
    <div className="border-t pt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 py-1 text-sm font-medium text-primary"
      >
        {label}
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
        />
      </button>
      {open ? (
        <div id={id} className="space-y-4 pt-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  tone,
  onRemove,
  removeLabel = "Remove from homepage",
  children,
}: {
  title?: string;
  description?: string;
  tone?: "default" | "warning";
  /** If set, shows a remove affordance (e.g. to deactivate a homepage section back to its palette card). */
  onRemove?: () => void;
  removeLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "space-y-3 transition-colors duration-200",
        tone === "warning" &&
          "animate-in fade-in rounded-md border border-amber-200 bg-amber-50 p-3 duration-300",
      )}
    >
      <div className="flex items-start justify-between gap-3 empty:hidden">
        {title || description ? (
          <div className="space-y-1">
            {title ? (
              <div className="text-sm font-semibold">{title}</div>
            ) : null}
            {description ? (
              <div className="text-xs text-muted-foreground">{description}</div>
            ) : null}
          </div>
        ) : null}
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 text-[12px] text-muted-foreground transition-colors hover:text-destructive"
          >
            {removeLabel}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

export function LabeledInput({
  label,
  hint,
  value,
  onChange,
  disabled,
  placeholder,
  inputMode,
  fieldId,
  onFocusField,
  onBlurField,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  /** Id used to highlight the matching element in the live preview (e.g. "hero.heading"). */
  fieldId?: string;
  onFocusField?: (fieldId: string) => void;
  onBlurField?: (fieldId: string) => void;
}) {
  const id = React.useId();
  const { changeWords } = useEditing();
  return (
    <div className={cn("space-y-1", disabled && "opacity-60")}>
      <label htmlFor={id} className="block text-xs font-medium">
        {label}
      </label>
      <Input
        id={id}
        value={value}
        inputMode={inputMode}
        onChange={(e) => {
          changeWords(id, value, e.target.value);
          onChange(e.target.value);
        }}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={fieldId ? () => onFocusField?.(fieldId) : undefined}
        onBlur={fieldId ? () => onBlurField?.(fieldId) : undefined}
      />
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

/**
 * A short set of choices as a segmented control: sizes, a button style.
 * Faster to scan than a dropdown when there are only three or four.
 */
export function LabeledChoice<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className={cn("space-y-1", disabled && "opacity-60")}>
      <div className="text-xs font-medium">{label}</div>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex rounded-md border border-border bg-muted p-0.5"
      >
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={cn(
                "rounded-[5px] px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed",
                selected
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

export function LabeledSwitch({
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
  fieldId,
  onFocusField,
  onBlurField,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (v: boolean) => void;
  fieldId?: string;
  onFocusField?: (fieldId: string) => void;
  onBlurField?: (fieldId: string) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border p-3 transition-all duration-200",
        checked && !disabled
          ? "border-primary/30 bg-primary/5"
          : "hover:bg-muted/40",
      )}
      onFocus={fieldId ? () => onFocusField?.(fieldId) : undefined}
      onBlur={fieldId ? () => onBlurField?.(fieldId) : undefined}
    >
      <div className="space-y-0.5">
        <div className="text-sm font-medium">{label}</div>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </div>
  );
}

export function LabeledColorInput({
  label,
  value,
  onChange,
  fieldId,
  onFocusField,
  onBlurField,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  fieldId?: string;
  onFocusField?: (fieldId: string) => void;
  onBlurField?: (fieldId: string) => void;
}) {
  return (
    <div
      className="space-y-1"
      onFocus={fieldId ? () => onFocusField?.(fieldId) : undefined}
      onBlur={fieldId ? () => onBlurField?.(fieldId) : undefined}
    >
      <div className="text-xs font-medium">{label}</div>

      <div className="flex items-center gap-3">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="border rounded h-9 w-9"
        />

        <input
          type="text"
          // A design's own colour can be written another way; the square
          // shows it, and the code is only worth reading as a hex.
          value={value?.includes("(") ? "" : value}
          aria-label={`${label} code`}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or a code, like #1f4d3a"
          className="w-full px-3 text-sm border rounded-md h-9 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20"
        />
      </div>
    </div>
  );
}

/**
 * Builds onFocusField/onBlurField handlers that write the focused field id
 * into draft.focusedField, so preview components can highlight it. Blur
 * only clears if this field is still the one focused (avoids clobbering a
 * focus that already moved to another field).
 */
export function useFieldFocus<T extends { focusedField?: string | null }>(
  setDraft: (updater: (prev: T) => T) => void,
) {
  const onFocusField = React.useCallback(
    (fieldId: string) => {
      setDraft((d) => ({ ...d, focusedField: fieldId }));
    },
    [setDraft],
  );

  const onBlurField = React.useCallback(
    (fieldId: string) => {
      setDraft((d) =>
        d.focusedField === fieldId ? { ...d, focusedField: null } : d,
      );
    },
    [setDraft],
  );

  return { onFocusField, onBlurField };
}

export function findSectionIndex(sections: any[], type: string) {
  return sections.findIndex((s) => s?.type === type);
}

export function sectionEnabled(sections: any[], type: string, fallback = true) {
  const i = findSectionIndex(sections, type);
  return i >= 0 ? !!sections[i]?.enabled : fallback;
}

export function deepMerge<T>(a: T, b: any): T {
  if (Array.isArray(a) || Array.isArray(b)) return b as T;
  if (a && typeof a === "object" && b && typeof b === "object") {
    const out: any = { ...(a as any) };
    for (const k of Object.keys(b)) out[k] = deepMerge(out[k], b[k]);
    return out;
  }
  return (b ?? a) as T;
}

export function mergeAtIndex(base: any[], index: number, patch: any) {
  const next = [...base];
  const current = next[index] ?? {};
  next[index] = deepMerge(current, patch);
  return next;
}

/**
 * Classes applied to a preview element when it matches the field currently
 * focused in the editor (draft.focusedField). Ring + offset makes it stand
 * out against the surrounding section-level highlight ring.
 */
export function fieldHighlightClass(
  focusedField: string | null | undefined,
  fieldId: string,
) {
  return focusedField === fieldId
    ? "ring-2 ring-offset-2 ring-primary rounded-sm transition-shadow"
    : "";
}
