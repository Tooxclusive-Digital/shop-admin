"use client";

import GenericSheet from "@/shared/ui/generic-sheet";
import { AuditLog } from "../types/audit.type";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { Box, Clock, FileText, Globe, User, Zap } from "lucide-react";

/** "22 Dec 2026, 14:03", to the second where it matters. */
export const auditDate = (value: string | Date, seconds = false) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: seconds ? "medium" : "short",
  }).format(new Date(value));

/** What one log entry recorded. */
export function AuditLogDetailsSheet({
  log,
  open,
  onOpenChange,
}: {
  log: AuditLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!log) return null;

  return (
    <GenericSheet
      open={open}
      onOpenChange={onOpenChange}
      title="What happened"
      description={auditDate(log.timestamp, true)}
    >
      <div className="space-y-4 text-sm mt-8 p-4">
        <FactList stacked>
          <Fact icon={User} label="User">
            {log.name}
          </Fact>
          <Fact icon={Clock} label="Time">
            {auditDate(log.timestamp, true)}
          </Fact>
          <Fact icon={Box} label="Area">
            {log.entity}
          </Fact>
          <Fact icon={Zap} label="Action">
            {log.action}
          </Fact>
          <Fact icon={FileText} label="Details" wide>
            <span className="break-all">{log.details || "—"}</span>
          </Fact>
          <Fact icon={Globe} label="IP address">
            {log.ipAddress || "—"}
          </Fact>
        </FactList>
        {log.changes && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">Changes</h3>
            <pre className="rounded-md bg-muted p-4 overflow-auto text-xs text-muted-foreground">
              {JSON.stringify(log.changes, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </GenericSheet>
  );
}
