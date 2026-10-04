"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { Layers, Package } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/shared/ui/section-heading";

function TypeOption({
  selected,
  onSelect,
  icon,
  title,
  body,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        selected
          ? "border-primary ring-1 ring-primary"
          : "hover:border-foreground/30",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg border [&_svg]:size-5",
          selected ? "text-primary" : "text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {body}
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
          selected && "border-primary bg-primary",
        )}
      >
        {selected ? <span className="size-1.5 rounded-full bg-white" /> : null}
      </span>
    </button>
  );
}

/**
 * Simple or variable as two described choices instead of a dropdown of
 * "Simple" and "Variable", which asked a merchant to know what those mean.
 * The choice decides whether the product has one price and stock or a
 * set of variants.
 */
export function ProductTypeCard() {
  const form = useFormContext();
  const type = useWatch({ control: form.control, name: "productType" });
  const isSimple = type === "simple";
  const choose = (value: "simple" | "variable") =>
    form.setValue("productType", value, { shouldDirty: true });

  return (
    <div className="rounded-lg border p-4 space-y-4">
      <SectionHeading>Product type</SectionHeading>
      <div role="radiogroup" aria-label="Product type" className="grid gap-3">
        <TypeOption
          selected={isSimple}
          onSelect={() => choose("simple")}
          icon={<Package />}
          title="One price and stock"
          body="A single item, like a candle or a book."
        />
        <TypeOption
          selected={!isSimple}
          onSelect={() => choose("variable")}
          icon={<Layers />}
          title="Has options"
          body="Sizes, colours or other choices, each with its own price and stock."
        />
      </div>
    </div>
  );
}
