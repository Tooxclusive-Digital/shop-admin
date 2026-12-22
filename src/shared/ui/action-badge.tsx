// components/ui/action-badge.tsx
import { Badge } from "@/shared/ui/badge";

/** What someone did. Only a deletion or a failure gets colour. */
export function ActionBadge({ action }: { action: string }) {
  const words = action.replace(/_/g, " ").toLowerCase();
  const label = words.charAt(0).toUpperCase() + words.slice(1);

  return (
    <Badge variant={/delet|fail/.test(words) ? "danger" : "muted"}>
      {label}
    </Badge>
  );
}
