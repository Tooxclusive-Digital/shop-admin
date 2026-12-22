"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

export function InvoicePreviewPane({
  html,
  loading,
  error,
  onRefresh,
  onDownloadPdf,
  downloading,
}: {
  html: string;
  loading?: boolean;
  error?: string | null;
  onRefresh: () => void;
  onDownloadPdf: () => Promise<void>;
  downloading?: boolean;
}) {
  return (
    <div className="min-w-0 border-t pt-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Preview</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onRefresh} disabled={loading}>
            <RefreshCw aria-hidden />
            Refresh preview
          </Button>
          <Button
            variant="outline"
            onClick={onDownloadPdf}
            isLoading={downloading}
            disabled={downloading}
          >
            Download PDF
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border p-5">
          <p className="text-sm font-medium">The preview didn&apos;t load</p>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        </div>
      ) : loading ? (
        <Skeleton className="min-h-[70vh] w-full rounded-lg" />
      ) : (
        <iframe
          title="Invoice preview"
          // White whatever the theme: it's the page as it prints.
          className="min-h-[700px] w-full rounded-lg border bg-white"
          srcDoc={html}
          sandbox="allow-same-origin"
        />
      )}
    </div>
  );
}
