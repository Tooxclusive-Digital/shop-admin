import { AppImage } from "@/shared/ui/app-image";
import { cn } from "@/lib/utils";
import { fieldHighlightClass } from "../helpers/helpers";
import { isOwnPicture } from "../helpers/pictures";

type Props = {
  theme: "suku" | "asiko";
  heading?: string;
  subtext?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageSrc?: string;
  imageAlt?: string;
  photoLeft?: boolean;
  slideCount: number;
  activeSlide: number;
  headingClass: string;
  phone: boolean;
  focusedField?: string | null;
};

function Line({ className }: { className?: string }) {
  return (
    <span
      className={cn("block h-2 rounded bg-current opacity-20", className)}
    />
  );
}

/**
 * The booking themes' heroes in the customiser. Suku: the shop's colour, a
 * photo melting into it and a booking bar. Asiko: a photo beside a card of
 * free times. Services and times are live on the storefront, so they are
 * only sketched here.
 */
export function BookingHeroPreview({
  theme,
  heading,
  subtext,
  ctaLabel,
  ctaHref,
  imageSrc,
  imageAlt,
  photoLeft,
  slideCount,
  activeSlide,
  headingClass,
  phone,
  focusedField,
}: Props) {
  const suku = theme === "suku";
  const left = !suku && photoLeft;
  // A button to the services gives the bar or card its words, as on the
  // storefront; one that leads elsewhere stands on its own.
  const toServices = !ctaHref || ctaHref === "#" || ctaHref === "/services";
  const barLabel =
    (toServices && ctaLabel) || (suku ? "See free times" : "All services");
  const highlightCta = fieldHighlightClass(focusedField, "hero.cta");

  const words = (
    <div className="space-y-2">
      <div
        className={cn(
          "w-fit leading-tight font-semibold",
          headingClass,
          fieldHighlightClass(focusedField, "hero.heading"),
        )}
      >
        {heading || "Headline"}
      </div>
      {subtext ? (
        <div
          className={cn(
            "w-fit text-xs opacity-90",
            fieldHighlightClass(focusedField, "hero.subtext"),
          )}
        >
          {subtext}
        </div>
      ) : null}
      {ctaLabel && !toServices ? (
        <span
          className={cn(
            "inline-block rounded border border-current px-3 py-1.5 text-xs font-medium",
            highlightCta,
          )}
        >
          {ctaLabel}
        </span>
      ) : null}
    </div>
  );

  const photo = isOwnPicture(imageSrc) ? (
    <div
      className={cn(
        "relative",
        phone
          ? "h-44"
          : cn("absolute inset-y-0 w-[55%]", left ? "left-0" : "right-0"),
        phone
          ? "mask-[linear-gradient(to_bottom,#000_70%,transparent)]"
          : left
            ? "mask-[linear-gradient(to_left,transparent,#000_30%)]"
            : "mask-[linear-gradient(to_right,transparent,#000_30%)]",
      )}
    >
      <AppImage
        fill
        sizes="600px"
        src={imageSrc!}
        alt={imageAlt ?? ""}
        className="object-cover object-[50%_30%]"
      />
    </div>
  ) : null;

  return (
    <div
      className="relative overflow-hidden"
      style={
        suku
          ? {
              backgroundColor: "hsl(var(--preview-primary))",
              color: "hsl(var(--preview-primary-foreground))",
            }
          : {
              backgroundColor: "hsl(var(--preview-accent))",
              color: "hsl(var(--preview-accent-foreground))",
            }
      }
    >
      {photo}
      <div
        className={cn(
          "relative flex flex-col gap-5",
          phone ? "p-4" : "min-h-72 p-6",
        )}
      >
        <div
          className={cn(
            "mb-auto",
            !phone && "w-1/2",
            !phone && left && "ml-auto",
          )}
        >
          {words}
          {suku ? null : (
            <div className="mt-4 space-y-2.5 rounded-lg bg-white p-3 text-neutral-900">
              <div className="flex justify-between text-[11px]">
                <span className="font-semibold">Free today</span>
                <span className={cn("underline", highlightCta)}>
                  {barLabel}
                </span>
              </div>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Line className="mr-auto w-20" />
                  <span className="h-5 w-10 rounded bg-neutral-100" />
                  <span className="h-5 w-10 rounded bg-neutral-100" />
                </div>
              ))}
            </div>
          )}
        </div>

        {suku ? (
          <div
            className={cn(
              "grid bg-white text-[11px] text-neutral-900",
              phone ? "grid-cols-1" : "grid-cols-4",
            )}
          >
            {["Service", "With", "Day"].map((label) => (
              <div key={label} className="space-y-1.5 p-3">
                <span className="opacity-70">{label}</span>
                <Line className="w-16" />
              </div>
            ))}
            <div
              className={cn(
                "flex items-center justify-center bg-neutral-900 p-3 font-medium text-white",
                highlightCta,
              )}
            >
              {barLabel}
            </div>
          </div>
        ) : null}

        {suku && slideCount > 1 ? (
          <div className="flex gap-1.5">
            {Array.from({ length: slideCount }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "size-1.5 rounded-full bg-current",
                  i !== activeSlide && "opacity-50",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
