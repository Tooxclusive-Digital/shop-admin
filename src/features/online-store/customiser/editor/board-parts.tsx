"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import { MediaLibrary } from "@/features/content/files/ui/media-library";
import { useEditing } from "../context/editing-context";
import { useShopPicture } from "../hooks/use-shop-picture";

/** What the cards for the bed homepage and the mattress pages share. */

export type Picture = { src: string; alt?: string };

/** Save at once: a choice, rather than something being typed. */
export const NOW = { debounceMs: 0 };

/** Opens the one media library these boards share. */
export const PickPicture = React.createContext<
  (use: (src: string) => void) => void
>(() => {});

export const setAt = <T,>(list: T[], i: number, changes: Partial<T>) =>
  list.map((item, k) => (k === i ? { ...item, ...changes } : item));
export const without = <T,>(list: T[], i: number) =>
  list.filter((_, k) => k !== i);

/** A picture's own size, which the shop needs to place numbers on it. */
export const sizeOf = (src: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new window.Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });

/** Empty means "use the product's own". */
export const orOwn = (v: string) => (v.trim() ? v : undefined);

export const FEELS = [
  { value: "firm", label: "Firm", sink: 0.12 },
  { value: "mediumFirm", label: "Medium firm", sink: 0.31 },
  { value: "medium", label: "Medium", sink: 0.75 },
  { value: "soft", label: "Soft", sink: 1 },
] as const;
export type Feel = (typeof FEELS)[number]["value"];

export const feelOf = (sink?: number): Feel =>
  FEELS.reduce((best, f) =>
    Math.abs(f.sink - (sink ?? 0.5)) < Math.abs(best.sink - (sink ?? 0.5))
      ? f
      : best,
  ).value;

/** Holds the media library, once for every picture field inside it. */
export function PicturePicker({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  // In an object: a function on its own would be called by the setter.
  const [picking, setPicking] = React.useState<{
    use: (src: string) => void;
  } | null>(null);
  const pick = React.useCallback(
    (use: (src: string) => void) => setPicking({ use }),
    [],
  );

  return (
    <PickPicture.Provider value={pick}>
      {children}
      <MediaLibrary
        open={!!picking}
        onClose={() => setPicking(null)}
        onSelect={(items) => {
          const src = items[0]?.url;
          if (src) picking?.use(src);
          setPicking(null);
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </PickPicture.Provider>
  );
}

export function Fold({
  title,
  description,
  small,
  onRemove,
  children,
}: {
  title: string;
  description?: string;
  /** One entry inside a section, rather than the section itself. */
  small?: boolean;
  onRemove?: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();

  return (
    <div
      className={cn(
        "border",
        small ? "rounded-md bg-background" : "rounded-lg bg-card shadow-sm",
      )}
    >
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-2.5 text-left"
        >
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block truncate",
                small ? "text-xs font-medium" : "text-sm font-semibold",
              )}
            >
              {title}
            </span>
            {description ? (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {description}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
        {onRemove ? (
          <RemoveButton label={`Remove ${title}`} onClick={onRemove} />
        ) : null}
      </div>
      {open ? (
        <div id={id} className="space-y-3 border-t p-3.5">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function RemoveButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
      aria-label={label}
      onClick={onClick}
    >
      <Trash2 className="size-4" />
    </Button>
  );
}

export function AddButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Button type="button" size="sm" variant="outline" onClick={onClick}>
      <Plus className="size-4" />
      {children}
    </Button>
  );
}

export function TextField({
  label,
  hint,
  rows = 2,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  hint?: string;
  rows?: number;
  value?: string;
  placeholder?: string;
  onChange: (v: string) => void;
}) {
  const id = React.useId();
  const { changeWords } = useEditing();
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium">{label}</div>
      <Textarea
        aria-label={label}
        rows={rows}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => {
          changeWords(id, value ?? "", e.target.value);
          onChange(e.target.value);
        }}
      />
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

export function PictureField({
  label = "Picture",
  hint,
  picture,
  alt,
  onChange,
}: {
  label?: string;
  hint?: string;
  picture?: Picture;
  /** What a newly chosen picture is of, for people who can't see it. */
  alt: string;
  onChange: (next: Picture) => void;
}) {
  const pick = React.useContext(PickPicture);
  const shopPicture = useShopPicture();
  const src = shopPicture(picture?.src);

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium">{label}</div>
      <div className="flex items-center gap-3">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-md border bg-muted">
          {src ? (
            <AppImage
              fill
              sizes="96px"
              src={src}
              alt=""
              className="object-contain"
            />
          ) : null}
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            pick((next) => onChange({ ...picture, src: next, alt }))
          }
        >
          {picture?.src ? "Change picture" : "Choose picture"}
        </Button>
      </div>
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}
