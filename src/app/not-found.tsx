import { SearchX } from "lucide-react";
import { EmptyState } from "@/shared/ui/empty-state";

/**
 * Admin's own 404, so a mistyped or stale link gets a page in the admin's
 * theme (light or dark) with a way back, instead of Next's built-in page,
 * which is always white.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 text-foreground">
      <EmptyState
        icon={<SearchX />}
        title="Page not found"
        description="This page doesn't exist or has moved. Check the address, or head back to your overview."
        primaryAction={{ label: "Go to Overview", href: "/dashboard" }}
      />
    </main>
  );
}
