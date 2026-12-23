/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { useShopPicture } from "../hooks/use-shop-picture";
import { productLabel } from "../editor/product-field";

/** The bed homepage's sections in the customiser's preview. The size is
 *  picked by the shopper, so King stands in for it here. */

const primary = {
  backgroundColor: "hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary-foreground))",
};

const inKing = (text?: string) => (text ?? "").replaceAll("{size}", "King");

const nameOf = (entry: any) =>
  entry.name || productLabel({ ...entry, productSlug: entry.product });

function Pic({
  src,
  className,
  contain,
}: {
  src?: string;
  className?: string;
  contain?: boolean;
}) {
  const picture = useShopPicture()(src);
  return (
    <div
      className={cn(
        "relative overflow-hidden",
        !contain && "rounded-xs bg-muted",
        className,
      )}
    >
      {picture ? (
        <AppImage
          fill
          sizes="450px"
          src={picture}
          alt=""
          className={contain ? "object-contain" : "object-cover"}
        />
      ) : null}
    </div>
  );
}

const Title = ({ children }: { children: React.ReactNode }) => (
  <div className="text-lg leading-tight whitespace-pre-line">{children}</div>
);

const Note = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[12px] text-muted-foreground">{children}</div>
);

const Button = ({ children }: { children: React.ReactNode }) => (
  <span
    className="inline-block rounded-xs px-4 py-2 text-xs font-medium"
    style={primary}
  >
    {children}
  </span>
);

export function BedHomePreview({
  section: s,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  switch (s?.type) {
    case "bedSizeSection":
      return (
        <div
          className={cn(
            "-mx-4 grid items-center gap-4 bg-muted/50 p-4",
            stacked ? "grid-cols-1" : "grid-cols-2",
          )}
        >
          <div className="space-y-3">
            <Title>{s.title}</Title>
            {s.text ? <div className="text-xs">{s.text}</div> : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button>{inKing(s.buttonLabel || "Make my {size} bed")}</Button>
              {s.link?.label ? (
                <span className="text-xs underline">{s.link.label}</span>
              ) : null}
            </div>
          </div>
          <Pic src={s.image?.src} className="aspect-square max-h-56 w-full" />
        </div>
      );

    case "bedLayersSection": {
      const layers: any[] = s.layers ?? [];
      return (
        <div className="space-y-3">
          <Title>{inKing(s.title)}</Title>
          {s.text ? <Note>{s.text}</Note> : null}
          <div>
            {layers.map((layer, i) => (
              <div
                key={layer.id ?? i}
                className={cn(
                  "flex items-center gap-3 border-b py-1.5",
                  layer.optional && "opacity-50",
                )}
              >
                <Pic src={layer.image?.src} contain className="h-9 w-16" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium">
                    {nameOf(layer)}
                  </div>
                  {layer.note ? <Note>{layer.note}</Note> : null}
                </div>
                <span
                  className="size-4 rounded-xs border"
                  style={layer.optional ? undefined : primary}
                />
              </div>
            ))}
          </div>
          <Button>{s.buttonLabel || "Add the bed to my bag"}</Button>
          {s.help?.label ? (
            <Note>
              {s.help.text} <span className="underline">{s.help.label}</span>
            </Note>
          ) : null}
        </div>
      );
    }

    case "beddingSetsSection":
      return (
        <div className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <Title>{s.title}</Title>
            {s.link?.label ? (
              <span className="text-xs underline">{s.link.label}</span>
            ) : null}
          </div>
          <div
            className={cn(
              "grid gap-3",
              stacked ? "grid-cols-2" : "grid-cols-5",
            )}
          >
            {(s.sets ?? []).map((set: any, i: number) => (
              <div key={i} className="space-y-1">
                <Pic
                  src={set.colors?.find((c: any) => c.src)?.src}
                  contain
                  className="h-20"
                />
                <div className="truncate text-xs font-medium">
                  {nameOf(set)}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "mattressPairSection":
      return (
        <div className="-mx-4 space-y-3 p-4" style={primary}>
          <Title>{s.title}</Title>
          {s.text ? <div className="text-xs opacity-80">{s.text}</div> : null}
          <div className="grid grid-cols-2 gap-4">
            {(s.mattresses ?? []).map((m: any, i: number) => (
              <div key={i} className="space-y-1.5">
                <Pic src={m.image?.src} contain className="h-28" />
                <div className="text-sm">{nameOf(m)}</div>
                <div className="text-[12px] opacity-80">{m.feel}</div>
              </div>
            ))}
          </div>
          {s.quote?.text ? (
            <div>
              <div className="text-sm">“{s.quote.text}”</div>
              <div className="text-[12px] opacity-80">{s.quote.by}</div>
            </div>
          ) : null}
        </div>
      );

    case "towelWallSection": {
      const colors: any[] = s.colors ?? [];
      return (
        <div className="space-y-3">
          <Title>{s.title}</Title>
          <div className="flex h-24 gap-0.5">
            {colors.map((c, i) => (
              <span
                key={i}
                className="flex-1 rounded-b-xs"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
          <Button>
            {(s.buttonLabel || "Choose {colour} towels").replaceAll(
              "{colour}",
              colors[0]?.name ?? "",
            )}
          </Button>
          {s.photo?.src ? (
            <div className="space-y-1">
              <Pic src={s.photo.src} className="h-24" />
              {s.photo.caption ? <Note>{s.photo.caption}</Note> : null}
            </div>
          ) : null}
        </div>
      );
    }

    case "roomTilesSection":
      return (
        <div className="space-y-3">
          <Title>{s.title}</Title>
          <div
            className={cn(
              "grid gap-3",
              stacked ? "grid-cols-2" : "grid-cols-3",
            )}
          >
            {(s.tiles ?? []).map((tile: any, i: number) => (
              <div
                key={i}
                className={cn(
                  "flex flex-col gap-1",
                  i === 0 && (stacked ? "col-span-2" : "row-span-2"),
                )}
              >
                <Pic
                  src={tile.image?.src}
                  contain={tile.contain}
                  className="min-h-20 flex-1"
                />
                <div className="text-xs font-medium">{tile.name}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case "homeStoresSection":
      return (
        <div
          className={cn(
            "-mx-4 grid items-center gap-4 bg-muted/50 p-4",
            stacked ? "grid-cols-1" : "grid-cols-2",
          )}
        >
          <Pic src={s.image?.src} className="h-40" />
          <div className="space-y-2">
            <Title>{s.title}</Title>
            {s.text ? <div className="text-xs">{s.text}</div> : null}
            <div className="grid grid-cols-2 gap-3">
              {(s.stores ?? []).map((store: any, i: number) => (
                <div key={i}>
                  <div className="text-xs font-medium">{store.name}</div>
                  <Note>{store.address}</Note>
                </div>
              ))}
            </div>
            {s.hours ? <Note>{s.hours}</Note> : null}
          </div>
        </div>
      );

    default:
      return null;
  }
}
