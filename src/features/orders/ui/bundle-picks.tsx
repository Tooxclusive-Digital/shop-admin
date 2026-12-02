import { cn } from "@/lib/utils";

type Pick = { name: string; variant: string | null; quantity: number };

/** The items picked for a bundle line (metadata.bundleSelections), if it is one. */
export function bundlePicksOf(metadata: unknown): Pick[] {
  const picks = (metadata as { bundleSelections?: unknown } | null | undefined)
    ?.bundleSelections;
  if (!Array.isArray(picks) || !picks.length) return [];
  return picks.map((raw) => {
    const p = (raw ?? {}) as Record<string, unknown>;
    const variant = p.variantTitle ? String(p.variantTitle) : "";
    return {
      name: String(p.componentName ?? "Item"),
      variant: variant && !/^default/i.test(variant) ? variant : null,
      quantity: Number(p.quantity ?? 1) || 1,
    };
  });
}

/** What's inside a bundle line: "Luxe Sheet – Queen / White ×2", one per row. */
export function BundlePicks({
  metadata,
  className,
}: {
  metadata: unknown;
  className?: string;
}) {
  const picks = bundlePicksOf(metadata);
  if (!picks.length) return null;
  return (
    <ul className={cn("space-y-0.5 text-xs text-muted-foreground", className)}>
      {picks.map((p, i) => (
        <li key={i}>
          {p.name}
          {p.variant ? ` – ${p.variant}` : ""}
          {p.quantity > 1 ? ` ×${p.quantity}` : ""}
        </li>
      ))}
    </ul>
  );
}
