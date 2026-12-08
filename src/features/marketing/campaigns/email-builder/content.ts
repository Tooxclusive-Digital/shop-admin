import { nanoid } from "nanoid";

/**
 * A campaign email as the builder edits it: blocks top to bottom, and
 * settings for the whole email. Saved as JSON in the campaign's
 * contentJson; the backend renders it (render-campaign-email.ts) and reads
 * the same shape.
 *
 * Product blocks also keep each product's name and photo, so the canvas
 * can draw them without a lookup. The backend ignores those and reads the
 * product fresh when it renders.
 */

export type Align = "left" | "center" | "right";
export type Spacing = "none" | "small" | "medium" | "large";
/** Modern, Classic, or the storefront's own fonts. */
export type FontChoice = "sans" | "serif" | "store";

export type LinkedImage = { src: string; alt: string; href: string };

export type ProductPreview = { name: string; imageUrl: string | null };

type Base = {
  id: string;
  padding?: Spacing;
  background?: string;
};

export type ImageBlock = Base &
  LinkedImage & { type: "image"; fullWidth: boolean };
export type ImagesBlock = Base & {
  type: "images";
  images: LinkedImage[];
  columns: 2 | 3;
};
export type TextBlock = Base & { type: "text"; html: string; align: Align };
export type ButtonBlock = Base & {
  type: "button";
  label: string;
  href: string;
  align: Align;
  color: string;
  textColor: string;
  rounded: boolean;
  fullWidth: boolean;
};
/** Under a product: a filled button, or a small caps link ("SHOP NOW").
 * Blocks saved before there was a choice have none: a button. */
export type ProductButtonStyle = "button" | "link";
export type ProductBlock = Base & {
  type: "product";
  productId: string;
  showPrice: boolean;
  buttonLabel: string;
  buttonStyle?: ProductButtonStyle;
  /** The button's fill, or the link's colour. Empty: the email's button
   * colour for a button, its text colour for a link. */
  buttonColor?: string;
  /** The button's text. Empty: dark or white, whichever reads. */
  buttonTextColor?: string;
  preview?: ProductPreview;
};
export type ProductsBlock = Base & {
  type: "products";
  productIds: string[];
  columns: 2 | 3;
  showPrice: boolean;
  buttonLabel: string;
  buttonStyle?: ProductButtonStyle;
  buttonColor?: string;
  buttonTextColor?: string;
  previews?: Record<string, ProductPreview>;
};
export type ImageTextBlock = Base & {
  type: "imageText";
  image: LinkedImage;
  html: string;
  imageSide: "left" | "right";
  buttonLabel: string;
  buttonHref: string;
};
export type VideoBlock = Base & {
  type: "video";
  videoUrl: string;
  still: string;
  alt: string;
};
export type DividerBlock = Base & {
  type: "divider";
  color: string;
  thickness: number;
};
export type SpacerBlock = Base & { type: "spacer"; height: number };
export type SocialBlock = Base & { type: "social"; align: Align };

export type EmailBlock =
  | ImageBlock
  | ImagesBlock
  | TextBlock
  | ButtonBlock
  | ProductBlock
  | ProductsBlock
  | ImageTextBlock
  | VideoBlock
  | DividerBlock
  | SpacerBlock
  | SocialBlock;

export type BlockType = EmailBlock["type"];

export type EmailSettings = {
  background: string;
  contentBackground: string;
  textColor: string;
  linkColor: string;
  buttonColor: string;
  /** Behind the footer: social icons, address, unsubscribe. */
  footerBackground: string;
  font: FontChoice;
};

export type EmailContent = {
  version: 2;
  settings: EmailSettings;
  blocks: EmailBlock[];
};

export const MAX_GRID_PRODUCTS = 6;

/** A new campaign's subject until the merchant writes one. */
export const UNTITLED_SUBJECT = "Untitled campaign";

/** Space above and below each kind, when the merchant hasn't picked. */
export const DEFAULT_SPACING: Record<BlockType, Spacing> = {
  image: "none",
  images: "none",
  text: "medium",
  button: "medium",
  product: "medium",
  products: "medium",
  imageText: "medium",
  video: "none",
  divider: "small",
  spacer: "none",
  social: "medium",
};

export const SPACING_PX: Record<Spacing, number> = {
  none: 0,
  small: 8,
  medium: 16,
  large: 32,
};

export function defaultSettings(brandColor?: string | null): EmailSettings {
  const brand = isHex(brandColor) ? brandColor! : "#111111";
  return {
    background: "#ffffff",
    contentBackground: "#ffffff",
    textColor: "#111111",
    linkColor: brand,
    buttonColor: brand,
    footerBackground: "#ffffff",
    font: "sans",
  };
}

export function isHex(v?: string | null): boolean {
  return !!v && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
}

/** #rgb or #rrggbb as [r, g, b], 0-255; white for anything else. */
function rgb(hex: string): [number, number, number] {
  if (!isHex(hex)) return [255, 255, 255];
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/** A product's button or caps link colours, as the email draws them. */
export function productButtonColours(
  block: { buttonColor?: string; buttonTextColor?: string },
  settings: EmailSettings,
) {
  const own = (v?: string) => (v && isHex(v) ? v : null);
  const fill = own(block.buttonColor) ?? settings.buttonColor;
  return {
    fill,
    text:
      own(block.buttonTextColor) ??
      (isLightColour(fill) ? "#1a1a1a" : "#ffffff"),
    // The product name's colour: the email's link colour can be the
    // (light) brand colour.
    link: own(block.buttonColor) ?? settings.textColor,
  };
}

/** Whether dark text reads better than white on this colour. */
export function isLightColour(hex: string): boolean {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
}

/** The colour moved `amount` (0-1) of the way to black or white. */
function towards(hex: string, to: "black" | "white", amount: number) {
  const end = to === "black" ? 0 : 255;
  return `#${rgb(hex)
    .map((v) =>
      Math.round(v + (end - v) * amount)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Behind the white social icons: dark on a light colour, a step lighter
 * than a dark one. */
export function iconBackground(bg: string): string {
  return isLightColour(bg) ? "#333333" : towards(bg, "white", 0.2);
}

/**
 * The footer's colours, as the email renders them (backend
 * render-campaign-email.ts): text is the footer colour taken towards
 * black or white, and a light footer that matches the email gets a
 * hairline above it.
 */
export function footerColours(s: EmailSettings) {
  const bg = isHex(s.footerBackground)
    ? s.footerBackground
    : s.contentBackground;
  const light = isLightColour(bg);
  const ink = (amount: number) =>
    towards(bg, light ? "black" : "white", amount);
  return {
    background: bg,
    strong: ink(light ? 0.72 : 0.62),
    soft: ink(light ? 0.6 : 0.5),
    link: ink(light ? 0.8 : 0.72),
    icon: iconBackground(bg),
    rule:
      light && bg.toLowerCase() === s.contentBackground.toLowerCase()
        ? ink(0.1)
        : null,
  };
}

/** A new block of a kind, as dropped from the sidebar. */
export function newBlock(type: BlockType): EmailBlock {
  const id = nanoid(10);
  const image: LinkedImage = { src: "", alt: "", href: "" };
  switch (type) {
    case "image":
      return { id, type, ...image, fullWidth: true };
    case "images":
      return { id, type, images: [{ ...image }, { ...image }], columns: 2 };
    case "text":
      return {
        id,
        type,
        html: "<h2>A short headline</h2><p>Two or three lines that say why this matters.</p>",
        align: "left",
      };
    case "button":
      return {
        id,
        type,
        label: "Shop now",
        href: "",
        align: "center",
        color: "",
        textColor: "#ffffff",
        rounded: true,
        fullWidth: false,
      };
    case "product":
      return {
        id,
        type,
        productId: "",
        showPrice: true,
        buttonLabel: "Shop now",
        buttonStyle: "button",
      };
    case "products":
      return {
        id,
        type,
        productIds: [],
        columns: 2,
        showPrice: true,
        buttonLabel: "Shop now",
        buttonStyle: "link",
        previews: {},
      };
    case "imageText":
      return {
        id,
        type,
        image: { ...image },
        html: "<h3>A headline</h3><p>A line or two beside the picture.</p>",
        imageSide: "left",
        buttonLabel: "",
        buttonHref: "",
      };
    case "video":
      return { id, type, videoUrl: "", still: "", alt: "" };
    case "divider":
      return { id, type, color: "#e5e5e5", thickness: 1 };
    case "spacer":
      return { id, type, height: 24 };
    case "social":
      return { id, type, align: "center" };
  }
}

/** A copy with fresh ids, for Duplicate. */
export function cloneBlock(block: EmailBlock): EmailBlock {
  return { ...structuredClone(block), id: nanoid(10) };
}

/**
 * Stored content as the builder's shape. Campaigns from before the builder
 * held only images ({ blocks: [{ imageUrl, linkUrl, alt, width }] }): a
 * full image becomes an image block, two halves an image row, as the
 * backend reads them.
 */
export function parseContent(
  raw: string | null | undefined,
  brandColor?: string | null,
): EmailContent {
  let parsed: RawContent | null = null;
  try {
    parsed = raw ? (JSON.parse(raw) as RawContent) : null;
  } catch {
    parsed = null;
  }
  const settings = defaultSettings(brandColor);
  const blocks: unknown[] = Array.isArray(parsed?.blocks) ? parsed.blocks : [];

  if (parsed?.version === 2) {
    const merged = { ...settings, ...(parsed.settings ?? {}) };
    // Saved before there was a choice: the footer matches the email, as
    // the backend reads it.
    if (!isHex(parsed.settings?.footerBackground)) {
      merged.footerBackground = merged.contentBackground;
    }
    return {
      version: 2,
      settings: merged,
      blocks: (blocks as Array<Partial<EmailBlock> | null>)
        .filter(
          (b): b is Partial<EmailBlock> => !!b && typeof b.type === "string",
        )
        .map((b) => ({ ...b, id: b.id || nanoid(10) }) as EmailBlock),
    };
  }

  const legacy = blocks as Array<LegacyBlock | null>;
  const out: EmailBlock[] = [];
  for (let i = 0; i < legacy.length; i++) {
    const b = legacy[i];
    const img: LinkedImage = {
      src: b?.imageUrl ?? "",
      alt: b?.alt ?? "",
      href: b?.linkUrl ?? "",
    };
    if (b?.width !== "half") {
      out.push({
        id: nanoid(10),
        type: "image",
        ...img,
        fullWidth: true,
        padding: "none",
      });
      continue;
    }
    const next = legacy[i + 1];
    const images = [img];
    if (next?.width === "half") {
      images.push({
        src: next.imageUrl ?? "",
        alt: next.alt ?? "",
        href: next.linkUrl ?? "",
      });
      i++;
    }
    out.push({
      id: nanoid(10),
      type: "images",
      images,
      columns: 2,
      padding: "none",
    });
  }
  return { version: 2, settings, blocks: out };
}

type RawContent = {
  version?: number;
  settings?: Partial<EmailSettings>;
  blocks?: unknown;
};

/** A block from before the builder: one image, full or half width. */
type LegacyBlock = {
  imageUrl?: string;
  linkUrl?: string;
  alt?: string;
  width?: "full" | "half";
};

export function serializeContent(content: EmailContent): string {
  return JSON.stringify(content);
}

/** Things to fix before sending, in the merchant's words. */
export function contentProblems(content: EmailContent): string[] {
  const problems: string[] = [];
  if (
    !content.blocks.some((b) => b.type !== "spacer" && b.type !== "divider")
  ) {
    problems.push("The email is empty.");
  }
  content.blocks.forEach((b, i) => {
    const n = i + 1;
    if (b.type === "image" && !b.src)
      problems.push(`Block ${n}: add an image.`);
    const described =
      (b.type === "image" && b.src && !b.alt.trim()) ||
      (b.type === "video" && b.still && !b.alt.trim());
    if (described) {
      problems.push(
        `Block ${n}: describe the image, for inboxes that hide images.`,
      );
    }
    if (b.type === "images" && b.images.some((img) => !img.src)) {
      problems.push(`Block ${n}: add every image in the row.`);
    }
    if (b.type === "button" && !b.href)
      problems.push(`Block ${n}: give the button a link.`);
    if (b.type === "product" && !b.productId)
      problems.push(`Block ${n}: pick a product.`);
    if (b.type === "products" && b.productIds.length === 0) {
      problems.push(`Block ${n}: pick products.`);
    }
    if (b.type === "video" && (!b.videoUrl || !b.still)) {
      problems.push(`Block ${n}: add the video link and a still.`);
    }
  });
  return problems;
}
