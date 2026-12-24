"use client";

import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import {
  departmentSettings,
  useShopDepartments,
} from "../hooks/use-shop-departments";
import { useShopPicture } from "../hooks/use-shop-picture";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

/** A sketch of the bed theme's shop page: its departments and their photos,
 *  with plain shapes for the products. */
export function ShopPagePreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  breakpoint?: PreviewBreakpoint;
}) {
  const { departments } = useShopDepartments();
  const shopPicture = useShopPicture();
  const phone = breakpoint === "mobile";
  const shown = departments.flatMap((d) => {
    const { hidden, photo } = departmentSettings(resolved, draft, d.slug);
    const src = photo?.src || d.photo;
    // Which of the ones that stand alone will show depends on what is in
    // them. One with a photo is the likeliest to.
    return hidden || !(d.holds.length || src)
      ? []
      : [{ ...d, src: shopPicture(src ?? undefined), section: !!src }];
  });

  return (
    <div>
      <div className="bg-primary p-5 text-primary-foreground">
        <div
          className={cn(
            "leading-snug font-semibold tracking-tight",
            phone ? "text-2xl" : "text-3xl",
          )}
        >
          Shop{" "}
          {["everything", "in any colour", "at any price"].map((word) => (
            <span
              key={word}
              className="mr-2 border-b-2 border-primary-foreground/60"
            >
              {word}
            </span>
          ))}
        </div>
        <div
          className={cn(
            "mt-4",
            phone
              ? "divide-y divide-primary-foreground/20"
              : "grid grid-cols-4 gap-4",
          )}
        >
          {shown.map((d) => (
            <div key={d.slug} className={phone ? "py-2" : undefined}>
              <div className="text-base font-semibold">{d.name}</div>
              {phone
                ? null
                : d.holds.slice(0, 5).map((name) => (
                    <div key={name} className="mt-1 truncate text-[11px]">
                      {name}
                    </div>
                  ))}
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-6 p-5">
        {shown
          .filter((d) => d.section)
          .map((d, i) => {
            const right = i % 2 === 1 && !phone;
            return (
              <div key={d.slug}>
                <div className="mb-2 text-2xl tracking-tight">{d.name}</div>
                <div
                  className={cn(
                    "grid gap-3",
                    phone ? "grid-cols-2" : "grid-cols-4",
                  )}
                >
                  <div
                    className={cn(
                      "relative col-span-2 overflow-hidden rounded bg-muted",
                      phone ? "aspect-5/4" : "row-span-2",
                      right && "col-start-3 row-start-1",
                    )}
                  >
                    {d.src ? (
                      <AppImage
                        fill
                        sizes="420px"
                        src={d.src}
                        alt=""
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  {[0, 1, 2, 3].map((k) => (
                    <div key={k} aria-hidden className="space-y-1.5">
                      <div className="aspect-4/5 rounded bg-muted" />
                      <div className="h-2 w-2/3 rounded bg-muted" />
                      <div className="h-2 w-1/3 rounded bg-muted" />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
