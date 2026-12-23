/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { ChevronDown, ImagePlus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { MediaLibrary } from "@/features/content/files/ui/media-library";
import { LabeledChoice, LabeledInput, LabeledSwitch } from "../helpers/helpers";
import { useShopPicture } from "../hooks/use-shop-picture";
import { LookPhoto } from "./look-photo";
import { ProductField, productLabel } from "./product-field";
import { useSection, type SaveSections } from "./use-section";

/**
 * The homepage that follows the size of the shopper's bed. Prices, sizes
 * and stock come from the products; these boards hold the words, the
 * pictures and which products show. Edits merge into what is saved, so
 * anything a board doesn't show is kept.
 */

type Props = { sections: any[]; autosaveSections: SaveSections };
type Picture = { src: string; alt?: string };
type Color = { name: string; hex: string; src?: string };

const NOW = { debounceMs: 0 };

/** Opens the one media library these boards share. */
const PickPicture = React.createContext<(use: (src: string) => void) => void>(
  () => {},
);

const setAt = <T,>(list: T[], i: number, changes: Partial<T>) =>
  list.map((item, k) => (k === i ? { ...item, ...changes } : item));
const without = <T,>(list: T[], i: number) => list.filter((_, k) => k !== i);

/** "/collections/throws" → "throws", whose products the shop then counts. */
const collectionOf = (href: string) =>
  href.match(/^\/collections\/(?:hubs\/)?([^/?#]+)/)?.[1];

/** A picture's own size, which the shop needs to place numbers on it. */
const sizeOf = (src: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new window.Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = src;
  });

function Fold({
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

function RemoveButton({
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

function AddButton({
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

/** A section's card: its switch first, then what it holds. */
function SectionFold({
  title,
  description,
  section,
  patch,
  children,
}: {
  title: string;
  description: string;
  section: any;
  patch: ReturnType<typeof useSection>["patch"];
  children: React.ReactNode;
}) {
  const shown = section.enabled !== false;
  return (
    <Fold
      title={title}
      description={shown ? description : "Hidden from the homepage"}
    >
      <LabeledSwitch
        label="Show on homepage"
        checked={shown}
        onCheckedChange={(v) => patch({ enabled: v }, NOW)}
      />
      {children}
    </Fold>
  );
}

function TextField({
  label,
  hint,
  rows = 2,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  rows?: number;
  value?: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium">{label}</div>
      <Textarea
        aria-label={label}
        rows={rows}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? (
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      ) : null}
    </div>
  );
}

function LinkFields({
  label = "Link",
  value,
  onChange,
}: {
  label?: string;
  value?: { label: string; href: string };
  /** Called with nothing when the label is emptied: no label, no link. */
  onChange: (next?: { label: string; href: string }) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <LabeledInput
        label={`${label} label`}
        value={value?.label ?? ""}
        placeholder="Optional"
        onChange={(v) =>
          onChange(
            v.trim()
              ? { ...value, label: v, href: value?.href || "/shop" }
              : undefined,
          )
        }
      />
      <LabeledInput
        label={label}
        value={value?.href ?? ""}
        placeholder="/shop"
        disabled={!value?.label}
        onChange={(v) => value && onChange({ ...value, href: v.trim() })}
      />
    </div>
  );
}

function PictureField({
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

function ColorsField({
  colors,
  pictures,
  hint = "Name each one as the product does.",
  max = 16,
  onChange,
}: {
  colors: Color[];
  /** Each colour has a picture of its own. */
  pictures?: boolean;
  hint?: string;
  max?: number;
  onChange: (next: Color[], opts?: { debounceMs?: number }) => void;
}) {
  const pick = React.useContext(PickPicture);
  const shopPicture = useShopPicture();

  return (
    <div className="space-y-2">
      <div>
        <div className="text-xs font-medium">Colours</div>
        <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>
      </div>
      {colors.map((color, i) => {
        const src = shopPicture(color.src);
        const name = color.name || `colour ${i + 1}`;
        return (
          <div key={i} className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`Shade of ${name}`}
              value={color.hex || "#ffffff"}
              onChange={(e) =>
                onChange(setAt(colors, i, { hex: e.target.value }))
              }
              className="size-9 shrink-0 rounded border"
            />
            <Input
              aria-label={`Name of colour ${i + 1}`}
              value={color.name}
              onChange={(e) =>
                onChange(setAt(colors, i, { name: e.target.value }))
              }
            />
            {pictures ? (
              <button
                type="button"
                aria-label={`${src ? "Change" : "Choose"} the picture of ${name}`}
                onClick={() =>
                  pick((next) => onChange(setAt(colors, i, { src: next }), NOW))
                }
                className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded border bg-muted text-muted-foreground hover:border-primary"
              >
                {src ? (
                  <AppImage
                    fill
                    sizes="36px"
                    src={src}
                    alt=""
                    className="object-contain"
                  />
                ) : (
                  <ImagePlus className="size-4" />
                )}
              </button>
            ) : null}
            <RemoveButton
              label={`Remove ${name}`}
              onClick={() => onChange(without(colors, i), NOW)}
            />
          </div>
        );
      })}
      {colors.length < max ? (
        <AddButton
          onClick={() =>
            onChange([...colors, { name: "", hex: "#ffffff" }], NOW)
          }
        >
          Add colour
        </AddButton>
      ) : null}
    </div>
  );
}

/** The product an entry sells. The name and photo are only for this editor. */
function EntryProduct({
  entry,
  onChange,
}: {
  entry: any;
  onChange: (changes: any) => void;
}) {
  return (
    <ProductField
      label="Product"
      value={{
        productSlug: entry.product,
        productName: entry.productName,
        productImage: entry.productImage,
      }}
      onChange={(p) =>
        onChange({
          product: p.productSlug,
          productName: p.productName,
          productImage: p.productImage,
        })
      }
    />
  );
}

const entryName = (entry: any, fallback: string) =>
  entry.name ||
  productLabel({ ...entry, productSlug: entry.product }) ||
  fallback;

/** Empty means "use the product's own". */
const orOwn = (v: string) => (v.trim() ? v : undefined);

const SIZE_HINT = "{size} turns into the size picked, such as King.";

function BedSizeBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "bedSizeSection",
    autosaveSections,
  );
  if (!s) return null;
  return (
    <SectionFold
      title="Bed size"
      description="Shoppers pick their size here, and every price below follows it"
      section={s}
      patch={patch}
    >
      <TextField
        label="Title"
        value={s.title}
        onChange={(v) => patch({ title: v })}
      />
      <TextField
        label="Text"
        value={s.text}
        onChange={(v) => patch({ text: v })}
      />
      <PictureField
        hint="A bed from straight above. It is cropped to the size picked."
        picture={s.image}
        alt="A bed seen from above"
        onChange={(image) => patch({ image }, NOW)}
      />
      <LabeledInput
        label="Button"
        hint={SIZE_HINT}
        value={s.buttonLabel ?? ""}
        onChange={(v) => patch({ buttonLabel: orOwn(v) })}
      />
      <LinkFields value={s.link} onChange={(link) => patch({ link })} />
    </SectionFold>
  );
}

function BedLayersBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "bedLayersSection",
    autosaveSections,
  );
  if (!s) return null;
  const layers: any[] = s.layers ?? [];
  const set = (i: number, changes: any, opts?: { debounceMs?: number }) =>
    patch({ layers: setAt(layers, i, changes) }, opts);

  return (
    <SectionFold
      title="Bed layers"
      description="The whole bed, priced together and added at once"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        hint={SIZE_HINT}
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <TextField
        label="Text"
        value={s.text}
        onChange={(v) => patch({ text: v })}
      />
      <div className="space-y-2">
        <div className="text-xs font-medium">Layers, from the top down</div>
        {layers.map((layer, i) => (
          <Fold
            key={layer.id ?? i}
            small
            title={entryName(layer, `Layer ${i + 1}`)}
          >
            <EntryProduct
              entry={layer}
              onChange={(p) => set(i, { ...p, name: undefined }, NOW)}
            />
            <LabeledSwitch
              label="Ticked to start with"
              checked={!layer.optional}
              onCheckedChange={(v) => set(i, { optional: !v }, NOW)}
            />
            <LabeledInput
              label="Name"
              value={layer.name ?? ""}
              placeholder="The product's own name"
              onChange={(v) => set(i, { name: orOwn(v) })}
            />
            <LabeledInput
              label="Note"
              value={layer.note ?? ""}
              placeholder="Optional"
              onChange={(v) => set(i, { note: orOwn(v) })}
            />
            <PictureField
              label="The layer on its own"
              hint="See-through, and drawn from the same angle as the others."
              picture={layer.image}
              alt=""
              onChange={(image) => set(i, { image }, NOW)}
            />
            <PictureField
              label="On a real bed"
              picture={layer.photo}
              alt={entryName(layer, "The layer on a bed")}
              onChange={(photo) => set(i, { photo }, NOW)}
            />
            <LabeledInput
              label="What that photo shows"
              value={layer.photoNote ?? ""}
              placeholder="Optional, such as: in white"
              onChange={(v) => set(i, { photoNote: orOwn(v) })}
            />
            {layer.colors?.length ? (
              <ColorsField
                pictures
                hint="Name each one as the product does. A colour with no picture tints the layer above."
                colors={layer.colors}
                onChange={(colors, opts) => set(i, { colors }, opts)}
              />
            ) : null}
          </Fold>
        ))}
      </div>
      <LabeledInput
        label="Button"
        value={s.buttonLabel ?? ""}
        onChange={(v) => patch({ buttonLabel: orOwn(v) })}
      />
      <LabeledInput
        label="Line under the button"
        value={s.help?.text ?? ""}
        placeholder="Optional"
        disabled={!s.help?.label}
        onChange={(v) => patch({ help: { ...s.help, text: v } })}
      />
      <LinkFields value={s.help} onChange={(help) => patch({ help })} />
    </SectionFold>
  );
}

const MAX_SETS = 8;

function BeddingSetsBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "beddingSetsSection",
    autosaveSections,
  );
  if (!s) return null;
  const sets: any[] = s.sets ?? [];
  const set = (i: number, changes: any, opts?: { debounceMs?: number }) =>
    patch({ sets: setAt(sets, i, changes) }, opts);

  return (
    <SectionFold
      title="Bedding sets"
      description="Sets on a shelf, priced in the size picked"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <LinkFields
        value={s.link}
        onChange={(link) =>
          patch({
            link: link && { ...link, collection: collectionOf(link.href) },
          })
        }
      />
      <div className="space-y-2">
        <div className="text-xs font-medium">Sets</div>
        {sets.map((entry, i) => (
          <Fold
            key={`${entry.product}-${i}`}
            small
            title={entryName(entry, `Set ${i + 1}`)}
            onRemove={() => patch({ sets: without(sets, i) }, NOW)}
          >
            <EntryProduct
              entry={entry}
              onChange={(p) => set(i, { ...p, name: undefined }, NOW)}
            />
            <LabeledInput
              label="Name"
              value={entry.name ?? ""}
              placeholder="The product's own name"
              onChange={(v) => set(i, { name: orOwn(v) })}
            />
            <ColorsField
              pictures
              hint="Name each one as the product does. It shows once it has a see-through picture."
              colors={entry.colors ?? []}
              onChange={(colors, opts) => set(i, { colors }, opts)}
            />
          </Fold>
        ))}
        {sets.length < MAX_SETS ? (
          <AddButton
            onClick={() =>
              patch(
                {
                  sets: [
                    ...sets,
                    { product: "", colors: [{ name: "", hex: "#ffffff" }] },
                  ],
                },
                NOW,
              )
            }
          >
            Add set
          </AddButton>
        ) : null}
      </div>
    </SectionFold>
  );
}

/** How far a ball sinks into the drawing of each feel. */
const FEELS = [
  { value: "firm", label: "Firm", sink: 0.12 },
  { value: "mediumFirm", label: "Medium firm", sink: 0.31 },
  { value: "medium", label: "Medium", sink: 0.75 },
  { value: "soft", label: "Soft", sink: 1 },
] as const;
type Feel = (typeof FEELS)[number]["value"];

const feelOf = (sink?: number): Feel =>
  FEELS.reduce((best, f) =>
    Math.abs(f.sink - (sink ?? 0.5)) < Math.abs(best.sink - (sink ?? 0.5))
      ? f
      : best,
  ).value;

function MattressesBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "mattressPairSection",
    autosaveSections,
  );
  const shopPicture = useShopPicture();
  if (!s) return null;
  const mattresses: any[] = s.mattresses ?? [];
  const set = (i: number, changes: any, opts?: { debounceMs?: number }) =>
    patch({ mattresses: setAt(mattresses, i, changes) }, opts);

  return (
    <SectionFold
      title="Mattresses"
      description="Two mattresses pulled apart, with what each layer does"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <TextField
        label="Text"
        value={s.text}
        onChange={(v) => patch({ text: v })}
      />
      {mattresses.map((m, i) => {
        const layers: any[] = m.layers ?? [];
        const src = shopPicture(m.image?.src);
        return (
          <Fold key={i} small title={entryName(m, `Mattress ${i + 1}`)}>
            <EntryProduct
              entry={m}
              onChange={(p) => set(i, { ...p, name: productLabel(p) }, NOW)}
            />
            <LabeledInput
              label="Name"
              value={m.name ?? ""}
              onChange={(v) => set(i, { name: v })}
            />
            <TextField
              label="Text"
              value={m.text}
              onChange={(v) => set(i, { text: v })}
            />
            <LabeledChoice<Feel>
              label="How it feels"
              value={feelOf(m.sink)}
              options={FEELS.map(({ value, label }) => ({ value, label }))}
              onChange={(v) =>
                set(i, { sink: FEELS.find((f) => f.value === v)!.sink }, NOW)
              }
            />
            <LabeledInput
              label="The feel in words"
              value={m.feel ?? ""}
              onChange={(v) => set(i, { feel: v })}
            />
            <LabeledInput
              label="Link label"
              value={m.linkLabel ?? ""}
              onChange={(v) => set(i, { linkLabel: orOwn(v) })}
            />
            <PictureField
              label="Pulled apart"
              hint="See-through, so it sits on the section's colour."
              picture={m.image}
              alt={`${entryName(m, "The mattress")} pulled apart into its layers`}
              onChange={async (image) => {
                const size = await sizeOf(image.src);
                set(i, { image: { ...image, ...size } }, NOW);
              }}
            />
            {src && layers.length ? (
              <div className="space-y-1.5">
                <LookPhoto
                  key={src}
                  src={src}
                  dots={layers.map((l, k) => ({
                    key: k,
                    label: l.name,
                    x: l.x,
                    y: l.y,
                  }))}
                  onMove={(k, at) =>
                    set(
                      i,
                      { layers: setAt(layers, k, at) },
                      { debounceMs: 300 },
                    )
                  }
                />
                <div className="text-[12px] text-muted-foreground">
                  Drag each number onto its layer.
                </div>
              </div>
            ) : null}
            <div className="space-y-2">
              <div className="text-xs font-medium">
                Layers, from the top down
              </div>
              {layers.map((l, k) => (
                <div key={k} className="flex items-start gap-2">
                  <span className="mt-2.5 w-4 shrink-0 text-center text-xs font-semibold tabular-nums">
                    {k + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Input
                      aria-label={`Name of layer ${k + 1}`}
                      value={l.name}
                      onChange={(e) =>
                        set(i, {
                          layers: setAt(layers, k, { name: e.target.value }),
                        })
                      }
                    />
                    <Input
                      aria-label={`What layer ${k + 1} does`}
                      value={l.text}
                      placeholder="What it does"
                      onChange={(e) =>
                        set(i, {
                          layers: setAt(layers, k, { text: e.target.value }),
                        })
                      }
                    />
                  </div>
                  <RemoveButton
                    label={`Remove layer ${k + 1}`}
                    onClick={() => set(i, { layers: without(layers, k) }, NOW)}
                  />
                </div>
              ))}
              {layers.length < 8 ? (
                <AddButton
                  onClick={() =>
                    set(
                      i,
                      {
                        layers: [
                          ...layers,
                          { name: "", text: "", x: 5, y: 90 },
                        ],
                      },
                      NOW,
                    )
                  }
                >
                  Add layer
                </AddButton>
              ) : null}
            </div>
          </Fold>
        );
      })}
      <TextField
        label="A customer's words"
        value={s.quote?.text}
        onChange={(v) =>
          patch({
            quote: v.trim() ? { text: v, by: s.quote?.by ?? "" } : undefined,
          })
        }
      />
      <LabeledInput
        label="Who said it"
        value={s.quote?.by ?? ""}
        disabled={!s.quote}
        onChange={(v) => patch({ quote: { ...s.quote, by: v } })}
      />
    </SectionFold>
  );
}

function TowelsBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "towelWallSection",
    autosaveSections,
  );
  if (!s) return null;
  const sizes: any[] = s.sizes ?? [];

  return (
    <SectionFold
      title="Towels"
      description="Every colour of one towel, side by side"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <EntryProduct entry={s} onChange={(p) => patch(p, NOW)} />
      <ColorsField
        hint="Name each one as the product does. One it isn't sold in is left out."
        colors={s.colors ?? []}
        onChange={(colors, opts) => patch({ colors }, opts)}
      />
      <div className="space-y-2">
        <div className="text-xs font-medium">Sizes</div>
        {sizes.map((size, i) => (
          <div key={size.name} className="grid grid-cols-2 gap-2">
            <Input
              aria-label={`What to call ${size.name}`}
              value={size.label ?? ""}
              onChange={(e) =>
                patch({ sizes: setAt(sizes, i, { label: e.target.value }) })
              }
            />
            <Input
              aria-label={`Measurements of ${size.name}`}
              value={size.measure ?? ""}
              onChange={(e) =>
                patch({ sizes: setAt(sizes, i, { measure: e.target.value }) })
              }
            />
          </div>
        ))}
      </div>
      <LabeledInput
        label="Button"
        hint="{colour} turns into the colour picked."
        value={s.buttonLabel ?? ""}
        onChange={(v) => patch({ buttonLabel: orOwn(v) })}
      />
      <PictureField
        label="Photo"
        picture={s.photo}
        alt="The towels in the shop"
        onChange={(photo) => patch({ photo }, NOW)}
      />
      <LabeledInput
        label="Words under the photo"
        value={s.photo?.caption ?? ""}
        placeholder="Optional"
        disabled={!s.photo?.src}
        onChange={(v) => patch({ photo: { ...s.photo, caption: orOwn(v) } })}
      />
    </SectionFold>
  );
}

/** One large tile and four small ones. */
const MAX_TILES = 5;

function RoomTilesBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "roomTilesSection",
    autosaveSections,
  );
  if (!s) return null;
  const tiles: any[] = s.tiles ?? [];
  const set = (i: number, changes: any, opts?: { debounceMs?: number }) =>
    patch({ tiles: setAt(tiles, i, changes) }, opts);

  return (
    <SectionFold
      title="Rest of the room"
      description="A large tile and four small ones, each to a category"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <div className="space-y-2">
        {tiles.map((tile, i) => (
          <Fold
            key={i}
            small
            title={tile.name || `Tile ${i + 1}`}
            onRemove={() => patch({ tiles: without(tiles, i) }, NOW)}
          >
            <LabeledInput
              label="Name"
              value={tile.name ?? ""}
              onChange={(v) => set(i, { name: v })}
            />
            <LabeledInput
              label="Link"
              value={tile.href ?? ""}
              placeholder="/collections/throws"
              hint="A category's link also shows how many products it holds."
              onChange={(v) => {
                const href = v.trim();
                set(i, { href, collection: collectionOf(href) });
              }}
            />
            <PictureField
              picture={tile.image}
              alt={tile.name ?? ""}
              onChange={(image) => set(i, { image }, NOW)}
            />
            <LabeledSwitch
              label="Show the whole picture"
              description="For a cut-out on white. Off, the picture fills the tile."
              checked={!!tile.contain}
              onCheckedChange={(v) => set(i, { contain: v }, NOW)}
            />
          </Fold>
        ))}
        {tiles.length < MAX_TILES ? (
          <AddButton
            onClick={() =>
              patch({ tiles: [...tiles, { name: "", href: "" }] }, NOW)
            }
          >
            Add tile
          </AddButton>
        ) : null}
      </div>
    </SectionFold>
  );
}

const MAX_STORES = 4;

function StoresBoard({ sections, autosaveSections }: Props) {
  const { section: s, patch } = useSection(
    sections,
    "homeStoresSection",
    autosaveSections,
  );
  if (!s) return null;
  const stores: any[] = s.stores ?? [];
  const set = (i: number, changes: any) =>
    patch({ stores: setAt(stores, i, changes) });

  return (
    <SectionFold
      title="Stores"
      description="Who runs the shop, and where to find it"
      section={s}
      patch={patch}
    >
      <LabeledInput
        label="Title"
        value={s.title ?? ""}
        onChange={(v) => patch({ title: v })}
      />
      <TextField
        label="Text"
        rows={4}
        value={s.text}
        onChange={(v) => patch({ text: v })}
      />
      <PictureField
        picture={s.image}
        alt={s.title ?? ""}
        onChange={(image) => patch({ image }, NOW)}
      />
      <div className="space-y-2">
        <div className="text-xs font-medium">Stores</div>
        {stores.map((store, i) => (
          <Fold
            key={i}
            small
            title={store.name || `Store ${i + 1}`}
            onRemove={() => patch({ stores: without(stores, i) }, NOW)}
          >
            <LabeledInput
              label="Name"
              value={store.name ?? ""}
              onChange={(v) => set(i, { name: v })}
            />
            <TextField
              label="Address"
              value={store.address}
              onChange={(v) => set(i, { address: v })}
            />
            <LabeledInput
              label="Phone"
              value={store.phone ?? ""}
              onChange={(v) => set(i, { phone: orOwn(v) })}
            />
            <LabeledInput
              label="Map link"
              value={store.mapsHref ?? ""}
              placeholder="https://maps.app.goo.gl/…"
              onChange={(v) => set(i, { mapsHref: orOwn(v.trim()) })}
            />
          </Fold>
        ))}
        {stores.length < MAX_STORES ? (
          <AddButton
            onClick={() =>
              patch({ stores: [...stores, { name: "", address: "" }] }, NOW)
            }
          >
            Add store
          </AddButton>
        ) : null}
      </div>
      <LabeledInput
        label="Opening hours"
        value={s.hours ?? ""}
        placeholder="Optional"
        onChange={(v) => patch({ hours: orOwn(v) })}
      />
    </SectionFold>
  );
}

export function BedHomeBoards(props: Props) {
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
      <div className="space-y-2.5">
        <BedSizeBoard {...props} />
        <BedLayersBoard {...props} />
        <BeddingSetsBoard {...props} />
        <MattressesBoard {...props} />
        <TowelsBoard {...props} />
        <RoomTilesBoard {...props} />
        <StoresBoard {...props} />
      </div>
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
