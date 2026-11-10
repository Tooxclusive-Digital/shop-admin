"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { FaEye } from "react-icons/fa";
import GenericSheet from "@/shared/ui/generic-sheet";
import { AuditLog } from "../types/audit.type";
import { Fact, FactList } from "@/shared/ui/fact-list";
import { Box, Clock, FileText, Globe, User, Zap } from "lucide-react";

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
        <Button variant="ghost" size="icon" onClick={() => setIsOpen(true)}>
          <FaEye size={18} />
        </Button>
      }
      title="Audit Log Details"
      description={`Action: ${initialData.action}`}
    >
      <div className="space-y-4 text-sm mt-8 p-4">
        <FactList stacked>
          <Fact icon={User} label="User">
            {initialData.name}
          </Fact>
          <Fact icon={Clock} label="Time">
            {new Date(initialData.timestamp).toLocaleString()}
          </Fact>
          <Fact icon={Box} label="Entity">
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
            <div className="text-muted-foreground font-medium mb-1">
              Changes
            </div>
            <pre className="rounded-md bg-muted p-4 overflow-auto text-xs text-muted-foreground">
              {JSON.stringify(initialData.changes, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </GenericSheet>
  );
}
