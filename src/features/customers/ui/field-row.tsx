import { cn } from "@/lib/utils";

// The customer forms (details, addresses, create) set labels in a column on
// the left, as the accounting software they are modelled on does: one edge
// for the eye to travel down rather than a fresh start per field.
export const ROW =
  "grid gap-1.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-4";
// Lines the label up with the text of the input beside it: inputs are h-10,
// then h-12 from md.
// leading-5 because FormLabel is leading-none and the plain labels are not.
export const ROW_LABEL =
  "text-sm leading-5 font-medium text-muted-foreground sm:pt-2.5 md:pt-3.5";
export const ROW_CONTROL = "min-w-0 sm:max-w-md";

/** A labelled row: label left, control right. */
export function Field({
  label,
  children,
  className,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(ROW, className)}>
      <span className={ROW_LABEL}>{label}</span>
      <div className={ROW_CONTROL}>{children}</div>
    </div>
  );
}
