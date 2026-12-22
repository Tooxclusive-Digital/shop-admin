// src/features/contact-emails/ui/contact-emails-mobile-row.tsx
"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import type { ContactEmailRow } from "../types/contact-email.type";
import {
  format,
  isSameDay,
  isThisYear,
  parseISO,
  isValid as isValidDate,
} from "date-fns";

function toDate(raw: any): Date | null {
  if (!raw) return null;
  if (raw instanceof Date) return isValidDate(raw) ? raw : null;
  if (typeof raw === "string") {
    const d = parseISO(raw);
    return isValidDate(d) ? d : null;
  }
  if (typeof raw === "number") {
    const d = new Date(raw);
    return isValidDate(d) ? d : null;
  }
  const d = new Date(raw);
  return isValidDate(d) ? d : null;
}

function fmtReceived(raw: any) {
  const d = toDate(raw);
  if (!d) return "—";
  const now = new Date();
  if (isSameDay(d, now)) return format(d, "p");
  return isThisYear(d) ? format(d, "MMM d") : format(d, "MMM d, yyyy");
}

function snippet(s?: string | null) {
  if (!s) return "—";
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > 110 ? clean.slice(0, 110) + "…" : clean;
}

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={status === "new" ? "info" : "muted"} className="capitalize">
      {status}
    </Badge>
  );
}

export function ContactEmailsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<ContactEmailRow>) {
  const m = row.original;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(m))}
      title={m.name ?? m.email ?? "—"}
      lines={[
        m.subject && <span className="text-foreground">{m.subject}</span>,
        snippet(m.message),
        facts(m.name && m.email, fmtReceived(m.createdAt)),
      ]}
      status={<StatusBadge status={m.status} />}
    />
  );
}
