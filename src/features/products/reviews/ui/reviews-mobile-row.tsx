"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Review } from "../types/review.type";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { Button } from "@/shared/ui/button";
import { getReviewStatusVariant } from "@/shared/lib/status-variants";
import { ReviewSubject, VerifiedMark } from "./review-subject";

function StatusBadge({ approved }: { approved: boolean }) {
  return (
    <Badge variant={getReviewStatusVariant(approved)}>
      {approved ? "Approved" : "Pending"}
    </Badge>
  );
}

function formatDate(raw?: string | Date | null) {
  const date = raw ? (raw instanceof Date ? raw : new Date(raw)) : null;
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function ReviewsMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<Review>) {
  const r = row.original;

  const meta = (table.options.meta ?? {}) as {
    onModerate?: (review: Review) => void;
  };

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={r.authorName || r.authorEmail || "No name"}
      lines={[
        facts(`${r.rating} out of 5`, formatDate(r.createdAt)),
        r.authorName && r.authorEmail,
        r.verified && <VerifiedMark review={r} />,
      ]}
      status={<StatusBadge approved={Boolean(r.isApproved)} />}
      footer={
        <div className="space-y-2.5">
          {r.review && <p className="line-clamp-2 text-sm">{r.review}</p>}
          <div className="flex items-end justify-between gap-3">
            <ReviewSubject review={r} />
            <Button
              variant="clean"
              size="sm"
              className="h-8 shrink-0"
              onClick={() => meta.onModerate?.(r)}
            >
              Moderate
            </Button>
          </div>
        </div>
      }
    />
  );
}
