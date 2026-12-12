"use client";

import Link from "next/link";
import { PiSealCheckFill } from "react-icons/pi";
import type { Review } from "../types/review.type";

/** "Verified buyer": written from a review link for a real order or booking. */
export function VerifiedMark({ review }: { review: Review }) {
  if (!review.verified) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
      <PiSealCheckFill className="size-3.5" />
      Verified buyer
    </span>
  );
}

/** What was reviewed, and the order it came from. */
export function ReviewSubject({ review }: { review: Review }) {
  const name =
    review.subjectName ??
    (review.subjectType === "service" ? "A service" : "A product");
  return (
    <div className="min-w-0 space-y-0.5">
      <div className="max-w-56 truncate text-sm xl:max-w-xs">{name}</div>
      {review.orderId && review.orderNumber ? (
        <Link
          href={`/sales/orders/${review.orderId}`}
          className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          Order {review.orderNumber}
        </Link>
      ) : review.appointmentId ? (
        <div className="text-xs text-muted-foreground">Appointment</div>
      ) : null}
    </div>
  );
}
