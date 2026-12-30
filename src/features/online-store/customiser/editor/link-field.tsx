"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import {
  ChevronsUpDown,
  FileText,
  MessageCircle,
  Package,
  PencilLine,
  Tag,
} from "lucide-react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useProductSearch } from "@/shared/hooks/use-product-search";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { cn } from "@/lib/utils";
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
import { useEditing } from "../context/editing-context";
import { collectionHref } from "../helpers/nav-items";

const PAGES = [
  { href: "/", name: "Home" },
  { href: "/shop", name: "All products" },
  { href: "/services", name: "Services", bookings: true },
  { href: "/about-us", name: "About us" },
  { href: "/contact", name: "Contact" },
  { href: "/blog", name: "Blog" },
];

const slugOf = (href: string, under: string) =>
  href.match(new RegExp(`^/${under}/(?:hubs/)?([^/?#]+)/?$`))?.[1];

/**
 * Where a button or a photo goes: chosen from the shop's own pages,
 * categories and products, or typed. An address already saved shows as it
 * is when it isn't one of those.
 */
export function LinkField({
  label = "Opens",
  hint,
  value,
  onChange,
  disabled,
  clearable,
}: {
  label?: string;
  hint?: string;
  value: string;
  onChange: (href: string) => void;
  disabled?: boolean;
  /** The link can be left out. */
  clearable?: boolean;
}) {
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { categories } = useCategories(session, axios, activeStoreId);
  const { bookingsEnabled } = useBookingsEnabled();
  const { whatsapp } = useEditing();
  const [open, setOpen] = React.useState(false);
  const [typing, setTyping] = React.useState(false);
  const id = React.useId();

  const all = categories ?? [];
  const pages = PAGES.filter((p) => !p.bookings || bookingsEnabled);
  // "#" is what a button without a link is saved with.
  const href = value.trim() === "#" ? "" : value.trim();
  const category = slugOf(href, "collections");
  const product = slugOf(href, "products");
  const known =
    pages.find((p) => p.href === href)?.name ??
    all.find((c) => c.slug === category)?.name ??
    (/^https:\/\/wa\.me\//.test(href)
      ? "WhatsApp chat with you"
      : product
        ? product.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())
        : null);

  const pick = (next: string) => {
    setTyping(false);
    setOpen(false);
    onChange(next);
  };

  return (
    <div className={cn("space-y-1", disabled && "opacity-60")}>
      <div id={id} className="text-xs font-medium">
        {label}
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-labelledby={id}
            disabled={disabled}
            className="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-left text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 disabled:cursor-not-allowed"
          >
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                !href && "text-muted-foreground",
              )}
            >
              {typing ? "Another address" : href ? (known ?? href) : "Choose"}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0"
        >
          {open ? (
            <Places
              storeId={activeStoreId}
              pages={pages}
              categories={all}
              whatsapp={whatsapp}
              clearable={clearable && !!href}
              onPick={pick}
              onType={() => {
                setTyping(true);
                setOpen(false);
              }}
            />
          ) : null}
        </PopoverContent>
      </Popover>
      {typing ? (
        <Input
          autoFocus
          aria-label="Address"
          value={href}
          disabled={disabled}
          placeholder="https:// or a page such as /shop"
          onChange={(e) => onChange(e.target.value)}
        />
      ) : null}
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

function Places({
  storeId,
  pages,
  categories,
  whatsapp,
  clearable,
  onPick,
  onType,
}: {
  storeId?: string | null;
  pages: { href: string; name: string }[];
  categories: {
    id: string;
    name: string;
    slug: string;
    parentId: string | null;
  }[];
  whatsapp: string;
  clearable?: boolean;
  onPick: (href: string) => void;
  onType: () => void;
}) {
  const [q, setQ] = React.useState("");
  const { options, setSearch } = useProductSearch(storeId);

  // Products are searched as the merchant types, not on every key.
  React.useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q, setSearch]);

  const needle = q.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(needle);
  const shownPages = pages.filter((p) => matches(p.name));
  const shownCategories = categories
    .filter((c) => matches(c.name))
    .slice(0, needle ? 12 : 30);
  // Unasked, a long list of products only hides the rest.
  const products = needle ? options.slice(0, 8) : [];

  return (
    <Command shouldFilter={false}>
      <CommandInput
        value={q}
        onValueChange={setQ}
        placeholder="Search pages, categories, products"
      />
      <CommandList>
        <CommandEmpty>Nothing matches.</CommandEmpty>
        {shownPages.length ? (
          <CommandGroup heading="Pages">
            {shownPages.map((p) => (
              <CommandItem
                key={p.href}
                value={`page-${p.href}`}
                onSelect={() => onPick(p.href)}
              >
                <FileText className="size-4" /> {p.name}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {shownCategories.length ? (
          <CommandGroup heading="Categories">
            {shownCategories.map((c) => (
              <CommandItem
                key={c.id}
                value={`category-${c.id}`}
                onSelect={() => onPick(collectionHref(c, categories))}
              >
                <Tag className="size-4" />
                <span className="truncate">{c.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {products.length ? (
          <CommandGroup heading="Products">
            {products.map((p) => (
              <CommandItem
                key={p.id}
                value={`product-${p.id}`}
                onSelect={() => onPick(`/products/${p.slug}`)}
              >
                <Package className="size-4" />
                <span className="truncate">{p.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        <CommandGroup heading="Somewhere else">
          {whatsapp ? (
            <CommandItem
              value="whatsapp"
              onSelect={() => onPick(`https://wa.me/${whatsapp}`)}
            >
              <MessageCircle className="size-4" /> WhatsApp chat with you
            </CommandItem>
          ) : null}
          <CommandItem value="type" onSelect={onType}>
            <PencilLine className="size-4" /> Type an address
          </CommandItem>
          {clearable ? (
            <CommandItem value="none" onSelect={() => onPick("")}>
              No link
            </CommandItem>
          ) : null}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}
