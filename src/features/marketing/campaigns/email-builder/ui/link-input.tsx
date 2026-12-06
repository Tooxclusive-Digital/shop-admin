"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Home,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Search,
  Tag,
} from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductSearch } from "@/shared/hooks/use-product-search";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { useLiveStoreUrl } from "@/features/online-store/customiser/hooks/use-live-store-url";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";

/**
 * A link as the email needs it: a full web address, or mailto:/tel:.
 * "/products/x" becomes a page on the store's website, "name@shop.com"
 * an email link, and a bare "instagram.com/shop" gets https://.
 */
export function normalizeLink(raw: string, storeUrl: string | null): string {
  const v = raw.trim();
  if (!v) return "";
  if (/^(mailto|tel):/i.test(v)) return v;
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith("/")) return storeUrl ? `${storeUrl}${v}` : v;
  if (/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(v)) return `mailto:${v}`;
  if (/^\+?[\d\s-]{7,}$/.test(v)) return `tel:${v.replace(/[\s-]/g, "")}`;
  return `https://${v}`;
}

type Props = {
  value: string;
  onChange: (href: string) => void;
  storeId: string | null | undefined;
  placeholder?: string;
  autoFocus?: boolean;
  /** Enter pressed in the box. */
  onEnter?: () => void;
};

/**
 * Where a click goes: type an address, or choose a product, a category or
 * the home page from the store. Links to the store are tagged with the
 * campaign when the email is sent.
 */
export function LinkInput({
  value,
  onChange,
  storeId,
  placeholder = "https://…",
  autoFocus,
  onEnter,
}: Props) {
  const { url: storeUrl } = useLiveStoreUrl(storeId);
  const [open, setOpen] = useState(false);

  return (
    <div className="flex gap-1.5">
      <Input
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          const next = normalizeLink(e.target.value, storeUrl);
          if (next !== value) onChange(next);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          const next = normalizeLink(
            (e.target as HTMLInputElement).value,
            storeUrl,
          );
          if (next !== value) onChange(next);
          onEnter?.();
        }}
        className="h-9 min-w-0 flex-1 text-sm"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="h-9 shrink-0 px-2.5 text-xs"
            disabled={!storeId}
          >
            Choose
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-0">
          {open && (
            <LinkTargets
              storeId={storeId!}
              storeUrl={storeUrl}
              onPick={(href) => {
                onChange(href);
                setOpen(false);
              }}
            />
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

function LinkTargets({
  storeId,
  storeUrl,
  onPick,
}: {
  storeId: string;
  storeUrl: string | null;
  onPick: (href: string) => void;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [q, setQ] = useState("");
  const products = useProductSearch(storeId);
  const { categories } = useCategories(session, axios, storeId);

  // Search products as the merchant types, not on every key.
  const { setSearch } = products;
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q, setSearch]);

  const needle = q.trim().toLowerCase();
  const shownCategories = categories
    .filter((c) => c.isActive && c.name.toLowerCase().includes(needle))
    .slice(0, 6);

  return (
    <Command shouldFilter={false}>
      <CommandInput
        value={q}
        onValueChange={setQ}
        placeholder="Search products and categories"
      />
      <CommandList>
        {!storeUrl && (
          <p className="px-3 py-2 text-xs text-muted-foreground">
            Add your website&apos;s domain to link to products and categories.
          </p>
        )}
        <CommandEmpty>
          <span className="inline-flex items-center gap-1.5">
            <Search className="size-3.5" /> Nothing matches.
          </span>
        </CommandEmpty>

        {storeUrl && !needle && (
          <CommandGroup heading="Your website">
            <CommandItem value="home" onSelect={() => onPick(storeUrl)}>
              <Home className="size-4" /> Home page
            </CommandItem>
          </CommandGroup>
        )}

        {storeUrl && products.options.length > 0 && (
          <CommandGroup heading="Products">
            {products.options.slice(0, 8).map((p) => (
              <CommandItem
                key={p.id}
                value={`product-${p.id}`}
                onSelect={() => onPick(`${storeUrl}/products/${p.slug}`)}
              >
                <Package className="size-4" />
                <span className="truncate">{p.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {storeUrl && shownCategories.length > 0 && (
          <CommandGroup heading="Categories">
            {shownCategories.map((c) => (
              <CommandItem
                key={c.id}
                value={`category-${c.id}`}
                onSelect={() => onPick(`${storeUrl}/collections/${c.slug}`)}
              >
                <Tag className="size-4" />
                <span className="truncate">{c.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!needle && (
          <CommandGroup heading="Other">
            <CommandItem value="mailto" onSelect={() => onPick("mailto:")}>
              <Mail className="size-4" /> An email address
            </CommandItem>
            <CommandItem value="tel" onSelect={() => onPick("tel:")}>
              <Phone className="size-4" /> A phone number
            </CommandItem>
            <CommandItem
              value="whatsapp"
              onSelect={() => onPick("https://wa.me/")}
            >
              <MessageCircle className="size-4" /> A WhatsApp chat
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}
