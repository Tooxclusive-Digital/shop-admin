"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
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

export function AuditLogDetailsSheet({
  initialData,
}: {
  initialData: AuditLog;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <GenericSheet
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          View
        </Button>
      }
      title="What happened"
      description={auditDate(initialData.timestamp, true)}
    >
      <div className="space-y-4 text-sm mt-8 p-4">
        <FactList stacked>
          <Fact icon={User} label="User">
            {initialData.name}
          </Fact>
          <Fact icon={Clock} label="Time">
            {auditDate(initialData.timestamp, true)}
          </Fact>
          <Fact icon={Box} label="Area">
            {initialData.entity}
          </Fact>
          <Fact icon={Zap} label="Action">
            {initialData.action}
          </Fact>
          <Fact icon={FileText} label="Details" wide>
            <span className="break-all">{initialData.details || "—"}</span>
          </Fact>
          <Fact icon={Globe} label="IP address">
            {initialData.ipAddress || "—"}
          </Fact>
        </FactList>
        {initialData.changes && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">Changes</h3>
            <pre className="rounded-md bg-muted p-4 overflow-auto text-xs text-muted-foreground">
              {JSON.stringify(initialData.changes, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </GenericSheet>
  );
}
