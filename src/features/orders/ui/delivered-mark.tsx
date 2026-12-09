import { Car } from "lucide-react";
import { cn } from "@/lib/utils";

/** Whether a Fulfilled order's delivery has been handed over. */
export function isDelivered(
  status: string | null | undefined,
  deliveryStatus: string | null | undefined,
) {
  return status === "fulfilled" && deliveryStatus === "delivered";
}

/**
 * Shown beside a Fulfilled badge once the order's delivery has been handed
 * over. The order stays Fulfilled (it still counts as a sale); this says it
 * reached the customer. Same green as the Fulfilled badge's text.
 */
export function DeliveredMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#007a48] dark:text-[#4ade80]",
        className,
      )}
    >
      <Car className="size-3.5 shrink-0" aria-hidden="true" />
      Delivered
    </span>
  );
}
