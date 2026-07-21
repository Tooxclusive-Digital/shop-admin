"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { BiExport } from "react-icons/bi";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { DateRangePicker, type DateRange } from "@/shared/ui/date-range-picker";
import { cn } from "@/lib/utils";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useDownloadFile } from "@/shared/utils/useDownloadFile";

type Format = "excel" | "csv" | "pdf";

function defaultRange(): DateRange {
  const to = new Date();
  const from = new Date();
  from.setDate(1);
  return { from, to };
}

function buildUrl(format: Format, range: DateRange, storeId?: string | null) {
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const params = new URLSearchParams({
    format,
    from: fmt(range.from!),
    to: fmt(range.to ?? range.from!),
  });
  if (storeId) params.append("storeId", storeId);
  return `/api/invoices/reports/statement?${params.toString()}`;
}

export function PaymentsExportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: session } = useSession();
  const token = session?.backendTokens?.accessToken;
  const { activeStoreId } = useStoreScope();
  const { download, isLoading } = useDownloadFile(token);

  const [format, setFormat] = useState<Format>("excel");
  const [range, setRange] = useState<DateRange | undefined>(defaultRange);

  const handleExport = async () => {
    if (!range?.from) return;
    await download(buildUrl(format, range, activeStoreId));
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[95%] max-w-md">
        <DialogHeader>
          <DialogTitle>Download statement</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-foreground">Period</p>
            <DateRangePicker
              value={range}
              onChange={setRange}
              className="w-full"
              align="start"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-sm font-medium text-foreground">Format</p>
            <div className="flex gap-1.5">
              {(["excel", "csv", "pdf"] as Format[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={cn(
                    "flex-1 rounded-md border py-2 text-sm font-medium transition-colors uppercase",
                    format === f
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-muted/50",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            isLoading={isLoading}
            disabled={isLoading || !range?.from}
          >
            <BiExport className="mr-2" />
            Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
