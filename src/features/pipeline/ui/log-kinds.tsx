"use client";

import {
  CalendarDays,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  StickyNote,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TONES } from "../config/activity-colors";
import type { LoggableType } from "../types/pipeline.type";

/** What can be put on a deal by hand, each in its own colour. */
export const LOG_KINDS: {
  type: LoggableType;
  label: string;
  icon: React.ReactNode;
}[] = [
  { type: "note", label: "Note", icon: <StickyNote /> },
  { type: "call", label: "Call", icon: <Phone /> },
  { type: "whatsapp", label: "WhatsApp", icon: <MessageCircle /> },
  { type: "visit", label: "Visit", icon: <MapPin /> },
  { type: "email", label: "Email", icon: <Mail /> },
  { type: "instagram", label: "Instagram", icon: <Instagram /> },
  { type: "follow_up", label: "Follow-up", icon: <CalendarDays /> },
];

/** The row of kinds above a box to write in: the composer's, the Done dialog's. */
export function LogKindTabs<T extends LoggableType>({
  types,
  value,
  onChange,
  label,
  compact = false,
  className,
}: {
  types: readonly T[];
  value: T;
  onChange: (type: T) => void;
  label: string;
  /** Tighter, so they fit on one row in a dialog or the deal's column. */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex flex-wrap gap-0.5", className)}
    >
      {LOG_KINDS.filter((k) => types.includes(k.type as T)).map((k) => (
        <button
          key={k.type}
          type="button"
          role="tab"
          aria-selected={value === k.type}
          onClick={() => onChange(k.type as T)}
          className={cn(
            "inline-flex h-8 items-center rounded-md text-[14px] transition-colors",
            compact ? "gap-1 px-2" : "gap-1.5 px-3",
            value === k.type
              ? "bg-primary/10 font-semibold text-primary"
              : "font-medium text-foreground/75 hover:bg-muted",
          )}
        >
          <span
            aria-hidden
            className={cn("[&_svg]:size-3.5", TONES[k.type].icon)}
          >
            {k.icon}
          </span>
          {k.label}
        </button>
      ))}
    </div>
  );
}
