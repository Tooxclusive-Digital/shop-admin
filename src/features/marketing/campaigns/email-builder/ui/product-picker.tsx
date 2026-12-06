"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Package } from "lucide-react";
import {
  useProductSearch,
  type ProductSearchOption,
} from "@/shared/hooks/use-product-search";
import { AppImage } from "@/shared/ui/app-image";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";

/** A button that opens a product search; picking closes it. */
export function ProductPicker({
  storeId,
  excludeIds = [],
  onPick,
  children,
}: {
  storeId: string | null | undefined;
  excludeIds?: string[];
  onPick: (product: ProductSearchOption) => void;
  /** The trigger. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        {open && (
          <ProductResults
            storeId={storeId}
            excludeIds={excludeIds}
            onPick={(p) => {
              onPick(p);
              setOpen(false);
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

function ProductResults({
  storeId,
  excludeIds,
  onPick,
}: {
  storeId: string | null | undefined;
  excludeIds: string[];
  onPick: (product: ProductSearchOption) => void;
}) {
  const [q, setQ] = useState("");
  const { options, isLoading, setSearch } = useProductSearch(storeId);

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q, setSearch]);

  const shown = options.filter((p) => !excludeIds.includes(p.id));

  return (
    <Command shouldFilter={false}>
      <CommandInput
        value={q}
        onValueChange={setQ}
        placeholder="Search products"
      />
      <CommandList>
        <CommandEmpty>
          {isLoading ? "Searching…" : "No products found."}
        </CommandEmpty>
        {shown.map((p) => (
          <CommandItem key={p.id} value={p.id} onSelect={() => onPick(p)}>
            <ProductThumb imageUrl={p.imageUrl} name={p.name} />
            <span className="truncate">{p.name}</span>
          </CommandItem>
        ))}
      </CommandList>
    </Command>
  );
}

export function ProductThumb({
  imageUrl,
  name,
}: {
  imageUrl: string | null | undefined;
  name: string;
}) {
  return imageUrl ? (
    <AppImage
      src={imageUrl}
      alt={name}
      width={32}
      height={32}
      className="size-8 shrink-0 rounded object-cover"
    />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
      <Package className="size-4" />
    </span>
  );
}
