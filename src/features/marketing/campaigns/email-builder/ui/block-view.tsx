"use client";

import type { CSSProperties, ReactNode } from "react";
import { ImageIcon, PlayCircle, ShoppingBag } from "lucide-react";
import { AppImage } from "@/shared/ui/app-image";
import type { EmailSenderConfig } from "@/features/settings/email-config/types/email-sender-config.types";
import {
  DEFAULT_SPACING,
  SPACING_PX,
  footerColours,
  iconBackground,
  type EmailBlock,
  type EmailSettings,
  type LinkedImage,
  type ProductButtonStyle,
  type ProductPreview,
  productButtonColours,
} from "../content";
import { toSafeHtml } from "../safe-html";

/**
 * The canvas: each block drawn the way the email shows it, near enough to
 * edit by. Preview shows the exact email from the backend.
 *
 * The email is white paper whatever the admin theme, so colours here are
 * the email's own, not theme tokens.
 */

const SOCIAL_ICONS: Record<string, string> = {
  twitter:
    "https://cdn.salescenta.com/companies/019bbc22-ee74-7bfa-a6af-0a801a3d2e24/stores/019bbc3e-20be-7f38-85ed-c6867a6c0cfc/media/files/tmp/019ed187-04c4-7766-8527-64f736b21d4a-twitter.png",
  facebook:
    "https://cdn.salescenta.com/companies/019bbc22-ee74-7bfa-a6af-0a801a3d2e24/stores/019bbc3e-20be-7f38-85ed-c6867a6c0cfc/media/files/tmp/019ed186-2d61-7c32-bf6f-83c759dd1798-facebook.png",
  instagram:
    "https://cdn.salescenta.com/companies/019bbc22-ee74-7bfa-a6af-0a801a3d2e24/stores/019bbc3e-20be-7f38-85ed-c6867a6c0cfc/media/files/tmp/019ed186-bd42-7061-a6c0-b13dcf232a45-instagram.png",
  youtube:
    "https://cdn.salescenta.com/companies/019bbc22-ee74-7bfa-a6af-0a801a3d2e24/stores/019bbc3e-20be-7f38-85ed-c6867a6c0cfc/media/files/tmp/019ed186-768d-7ede-84f3-192c80b21ed7-youtube.png",
};

export function socialLinksOf(
  sender: EmailSenderConfig | null,
): Array<[string, string]> {
  try {
    const links = sender?.socialLinks ? JSON.parse(sender.socialLinks) : {};
    return ["twitter", "facebook", "instagram", "youtube"]
      .filter((k) => !!links?.[k])
      .map((k) => [k, links[k]]);
  } catch {
    return [];
  }
}

/** Styles for rich text, the same sizes the email uses. */
export const EMAIL_TEXT_CSS = `
.email-text p { margin: 0 0 12px 0; }
.email-text h1 { font-size: 30px; line-height: 1.2; margin: 0 0 12px 0; font-weight: 600; }
.email-text h2 { font-size: 24px; line-height: 1.25; margin: 0 0 10px 0; font-weight: 600; }
.email-text h3 { font-size: 19px; line-height: 1.3; margin: 0 0 8px 0; font-weight: 600; }
.email-text h1, .email-text h2, .email-text h3 { font-family: var(--email-heading-font, inherit); }
.email-text ul { list-style: disc; margin: 0 0 12px 0; padding-left: 22px; }
.email-text ol { list-style: decimal; margin: 0 0 12px 0; padding-left: 22px; }
.email-text li { margin: 0 0 4px 0; }
.email-text a { text-decoration: underline; color: var(--email-link, inherit); }
.email-text > :last-child { margin-bottom: 0; }
@keyframes email-drop-flash {
  from { background: rgba(59, 130, 246, 0.22); }
  to { background: transparent; }
}
.email-text-editor { font-family: var(--email-body-font, inherit); }
.email-text-editor h1 { font-size: 22px; }
.email-text-editor h2 { font-size: 18px; }
.email-text-editor h3 { font-size: 15px; }
.email-text-editor p.is-editor-empty:first-child::before {
  content: attr(data-placeholder); float: left; height: 0;
  pointer-events: none; opacity: 0.5;
}
`;

function Placeholder({
  icon,
  label,
  height = 160,
}: {
  icon: ReactNode;
  label: string;
  height?: number;
}) {
  return (
    <div
      style={{ height }}
      className="flex w-full flex-col items-center justify-center gap-1.5 bg-neutral-100 text-neutral-400"
    >
      {icon}
      <span className="text-xs">{label}</span>
    </div>
  );
}

function EmailImage({
  image,
  emptyLabel,
  width = 600,
}: {
  image: Pick<LinkedImage, "src" | "alt">;
  emptyLabel: string;
  width?: number;
}) {
  if (!image.src) {
    return (
      <Placeholder
        icon={<ImageIcon className="size-6" />}
        label={emptyLabel}
        height={Math.round(width * 0.5)}
      />
    );
  }
  return (
    <AppImage
      src={image.src}
      alt={image.alt}
      width={width}
      height={Math.round(width * 0.66)}
      className="block h-auto w-full"
    />
  );
}

function ProductCard({
  preview,
  showPrice,
  buttonLabel,
  buttonStyle,
  colours,
  settings,
  compact,
}: {
  preview: ProductPreview | undefined;
  showPrice: boolean;
  buttonLabel: string;
  buttonStyle: ProductButtonStyle;
  colours: { fill: string; text: string; link: string };
  settings: EmailSettings;
  compact: boolean;
}) {
  return (
    <div className="text-center">
      {preview?.imageUrl ? (
        <AppImage
          src={preview.imageUrl}
          alt={preview.name}
          width={400}
          height={400}
          className="mx-auto mb-3 block h-auto w-full"
          style={compact ? undefined : { maxWidth: 400 }}
        />
      ) : (
        <div className="mb-3">
          <Placeholder
            icon={<ShoppingBag className="size-6" />}
            label={preview ? "No photo" : "Pick a product"}
            height={compact ? 140 : 220}
          />
        </div>
      )}
      <div
        style={{
          fontSize: 15,
          fontWeight: 600,
          lineHeight: 1.4,
          color: settings.textColor,
        }}
      >
        {preview?.name ?? "Product name"}
      </div>
      {showPrice && (
        <div style={{ fontSize: 14, color: "#555555", marginTop: 4 }}>
          Price from your website
        </div>
      )}
      {buttonLabel && buttonStyle === "link" && (
        <span
          style={{
            display: "inline-block",
            marginTop: 12,
            color: colours.link,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textDecoration: "underline",
            textUnderlineOffset: 4,
          }}
        >
          {buttonLabel.toUpperCase()}
        </span>
      )}
      {buttonLabel && buttonStyle !== "link" && (
        <span
          style={{
            display: "inline-block",
            marginTop: 12,
            background: colours.fill,
            color: colours.text,
            borderRadius: 6,
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {buttonLabel}
        </span>
      )}
    </div>
  );
}

/** Space and background around a block, as the email gives it. */
function sectionStyle(
  block: EmailBlock,
  settings: EmailSettings,
  side: number,
): CSSProperties {
  const space = SPACING_PX[block.padding ?? DEFAULT_SPACING[block.type]];
  return {
    background: block.background || settings.contentBackground,
    padding: `${space}px ${side}px`,
  };
}

export function BlockView({
  block,
  settings,
  sender,
  mobile,
}: {
  block: EmailBlock;
  settings: EmailSettings;
  sender: EmailSenderConfig | null;
  mobile: boolean;
}) {
  switch (block.type) {
    case "image":
      return (
        <div style={sectionStyle(block, settings, block.fullWidth ? 0 : 24)}>
          <EmailImage image={block} emptyLabel="Add an image" />
        </div>
      );

    case "images": {
      const cols = block.columns;
      const gap = (block.padding ?? "none") === "none" ? 0 : 8;
      return (
        <div style={sectionStyle(block, settings, gap ? 20 : 0)}>
          <div
            className="grid"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gap }}
          >
            {Array.from({ length: cols }).map((_, i) => (
              <EmailImage
                key={i}
                image={block.images[i] ?? { src: "", alt: "" }}
                emptyLabel="Image"
                width={Math.round(600 / cols)}
              />
            ))}
          </div>
        </div>
      );
    }

    case "text":
      return (
        <div style={sectionStyle(block, settings, 24)}>
          <div
            className="email-text"
            style={{
              textAlign: block.align,
              color: settings.textColor,
              fontSize: 16,
              lineHeight: 1.6,
            }}
            // Cleaned to the editor's tags; links are not followed here.
            dangerouslySetInnerHTML={{ __html: toSafeHtml(block.html) }}
          />
        </div>
      );

    case "button":
      return (
        <div
          style={{
            ...sectionStyle(block, settings, 24),
            textAlign: block.align,
          }}
        >
          <span
            style={{
              display: block.fullWidth ? "block" : "inline-block",
              background: block.color || settings.buttonColor,
              color: block.textColor,
              borderRadius: block.rounded ? 6 : 0,
              padding: "14px 28px",
              fontSize: 15,
              fontWeight: 600,
              textAlign: "center",
            }}
          >
            {block.label || "Button"}
          </span>
        </div>
      );

    case "product":
      return (
        <div style={sectionStyle(block, settings, 24)}>
          <ProductCard
            preview={block.preview}
            showPrice={block.showPrice}
            buttonLabel={block.buttonLabel}
            buttonStyle={block.buttonStyle ?? "button"}
            colours={productButtonColours(block, settings)}
            settings={settings}
            compact={false}
          />
        </div>
      );

    case "products": {
      // Two across stay two across on phones; three stack.
      const cols = mobile && block.columns === 3 ? 1 : block.columns;
      const ids = block.productIds.length
        ? block.productIds
        : Array.from({ length: block.columns }, (_, i) => `empty-${i}`);
      return (
        <div style={sectionStyle(block, settings, 16)}>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              columnGap: 16,
              rowGap: 20,
            }}
          >
            {ids.map((id) => (
              <ProductCard
                key={id}
                preview={block.previews?.[id]}
                showPrice={block.showPrice}
                buttonLabel={block.buttonLabel}
                buttonStyle={block.buttonStyle ?? "button"}
                colours={productButtonColours(block, settings)}
                settings={settings}
                compact
              />
            ))}
          </div>
        </div>
      );
    }

    case "imageText": {
      const image = (
        <EmailImage image={block.image} emptyLabel="Add an image" width={300} />
      );
      const text = (
        <div>
          <div
            className="email-text"
            style={{ color: settings.textColor, fontSize: 16, lineHeight: 1.6 }}
            dangerouslySetInnerHTML={{ __html: toSafeHtml(block.html) }}
          />
          {block.buttonLabel && (
            <span
              style={{
                display: "inline-block",
                marginTop: 12,
                background: settings.buttonColor,
                color: "#ffffff",
                borderRadius: 6,
                padding: "12px 24px",
                fontSize: 15,
                fontWeight: 600,
              }}
            >
              {block.buttonLabel}
            </span>
          )}
        </div>
      );
      return (
        <div style={sectionStyle(block, settings, 24)}>
          {mobile ? (
            <div className="flex flex-col gap-3">
              {image}
              {text}
            </div>
          ) : (
            <div
              className="grid items-center gap-4"
              style={{ gridTemplateColumns: "1fr 1fr" }}
            >
              {block.imageSide === "left" ? image : text}
              {block.imageSide === "left" ? text : image}
            </div>
          )}
        </div>
      );
    }

    case "video":
      return (
        <div style={sectionStyle(block, settings, 0)}>
          {block.still ? (
            <EmailImage
              image={{ src: block.still, alt: block.alt }}
              emptyLabel=""
            />
          ) : (
            <Placeholder
              icon={<PlayCircle className="size-8" />}
              label="Add a still and the video's link"
              height={300}
            />
          )}
        </div>
      );

    case "divider":
      return (
        <div style={sectionStyle(block, settings, 24)}>
          <div
            style={{ borderTop: `${block.thickness}px solid ${block.color}` }}
          />
        </div>
      );

    case "spacer":
      return (
        <div style={sectionStyle(block, settings, 0)}>
          <div style={{ height: block.height }} />
        </div>
      );

    case "social": {
      const links = socialLinksOf(sender);
      return (
        <div
          style={{
            ...sectionStyle(block, settings, 24),
            textAlign: block.align,
          }}
        >
          {links.length ? (
            <SocialIcons
              links={links}
              iconBg={iconBackground(
                block.background || settings.contentBackground,
              )}
            />
          ) : (
            <span className="text-xs text-neutral-400">
              Add social links in Email settings
            </span>
          )}
        </div>
      );
    }
  }
}

function SocialIcons({
  links,
  iconBg = "#333333",
}: {
  links: Array<[string, string]>;
  iconBg?: string;
}) {
  return (
    <span className="inline-flex gap-3">
      {links.map(([name]) => (
        <span
          key={name}
          className="inline-flex size-7 overflow-hidden rounded-full"
          style={{ background: iconBg }}
        >
          <AppImage
            src={SOCIAL_ICONS[name]}
            alt={name}
            width={28}
            height={28}
            className="size-7"
          />
        </span>
      ))}
    </span>
  );
}

/** The fixed top of every email: the logo on the brand colour. */
export function EmailHeaderView({
  sender,
  storeName,
}: {
  sender: EmailSenderConfig | null;
  storeName: string;
}) {
  return (
    <div
      className="flex items-center justify-center p-6"
      style={{ background: sender?.brandColor || "#000000" }}
    >
      {sender?.logoUrl ? (
        <AppImage
          src={sender.logoUrl}
          alt={sender.fromName}
          width={160}
          height={40}
          className="h-10 w-auto"
        />
      ) : (
        <span style={{ color: "#ffffff", fontSize: 20, fontWeight: 700 }}>
          {sender?.fromName || storeName}
        </span>
      )}
    </div>
  );
}

/** The bottom of every email: its details from email settings, on the
 * campaign's footer colour. */
export function EmailFooterView({
  sender,
  storeName,
  settings,
}: {
  sender: EmailSenderConfig | null;
  storeName: string;
  settings: EmailSettings;
}) {
  const links = socialLinksOf(sender);
  const c = footerColours(settings);
  return (
    <div
      className="space-y-1.5 px-6 py-8 text-center"
      style={{
        background: c.background,
        borderTop: c.rule ? `1px solid ${c.rule}` : undefined,
        fontSize: 11,
        color: c.strong,
      }}
    >
      {links.length > 0 && (
        <div className="pb-2.5">
          <SocialIcons links={links} iconBg={c.icon} />
        </div>
      )}
      {sender?.footerTagline && (
        <div style={{ fontSize: 12 }}>{sender.footerTagline}</div>
      )}
      <div>
        {sender?.fromName || storeName}
        {sender?.companyAddress ? ` | ${sender.companyAddress}` : ""}
      </div>
      <div style={{ color: c.soft }}>
        © {new Date().getFullYear()} | All rights reserved.
      </div>
      <div style={{ color: c.soft }}>
        No longer want to receive these emails?{" "}
        <span style={{ color: c.link, textDecoration: "underline" }}>
          Unsubscribe
        </span>
      </div>
    </div>
  );
}
