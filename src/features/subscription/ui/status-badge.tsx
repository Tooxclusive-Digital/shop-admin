// features/subscriptions/components/status-badge.tsx
import { Badge } from "@/shared/ui/badge";
import { getSubscriptionStatusVariant } from "@/shared/lib/status-variants";

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={getSubscriptionStatusVariant(status)}>
      {status === "past_due"
        ? "Past due"
        : status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}
