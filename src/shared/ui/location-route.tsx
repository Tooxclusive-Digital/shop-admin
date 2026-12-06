import { MapPin, Store, Warehouse, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** A location's kind (inventory_locations.type) as an icon; a pin otherwise. */
export function LocationTypeIcon({
  type,
  className,
}: {
  type?: string | null;
  className?: string;
}) {
  if (type === "warehouse") return <Warehouse className={className} />;
  if (type === "store") return <Store className={className} />;
  return <MapPin className={className} />;
}

export type RouteEnd = {
  /** "From", "To", "Ships from"… */
  label: string;
  name: string;
  /** "warehouse" | "store" | …, picks the icon. */
  type?: string | null;
};

function End({ end, align }: { end: RouteEnd; align?: "end" }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3",
        align === "end" && "flex-row-reverse text-right",
      )}
    >
      {/* Off on narrow phones, where names need the room. */}
      <div className="hidden size-9 shrink-0 items-center justify-center rounded-md border bg-muted/50 text-muted-foreground min-[400px]:flex">
        <LocationTypeIcon type={end.type} className="size-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{end.label}</div>
        <div className="text-sm font-medium wrap-break-word">{end.name}</div>
      </div>
    </div>
  );
}

/**
 * Stock going from one location to another: each end with its kind as
 * an icon, and what's happening between them (a truck and "In transit")
 * in the middle. `active` draws the line dashed, for something on the
 * move. Unboxed: put it inside the section it belongs to.
 */
export function LocationRoute({
  from,
  to,
  via,
  className,
}: {
  from: RouteEnd;
  to: RouteEnd;
  via: { icon: LucideIcon; label: string; active?: boolean };
  className?: string;
}) {
  const ViaIcon = via.icon;
  const line = cn(
    "hidden h-px w-6 sm:block",
    via.active ? "border-t border-dashed border-current" : "bg-border",
  );
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3",
        className,
      )}
    >
      <End end={from} />
      <div className="flex flex-col items-center gap-1 px-1 text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className={line} />
          <ViaIcon className={cn("size-4", via.active && "text-foreground")} />
          <span className={line} />
        </div>
        <span className="text-[12px] whitespace-nowrap">{via.label}</span>
      </div>
      <End end={to} align="end" />
    </div>
  );
}
