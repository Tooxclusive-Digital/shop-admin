"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Separator } from "@/shared/ui/separator";
import { CampaignImageUpload } from "../../ui/campaign-image-upload";
import {
  DEFAULT_SPACING,
  MAX_GRID_PRODUCTS,
  type ButtonBlock,
  type DividerBlock,
  type EmailBlock,
  type EmailSettings,
  type ImageBlock,
  type ImagesBlock,
  type ImageTextBlock,
  type LinkedImage,
  type ProductBlock,
  type ProductButtonStyle,
  type ProductsBlock,
  type SocialBlock,
  type SpacerBlock,
  type TextBlock,
  type VideoBlock,
  productButtonColours,
} from "../content";
import { ELEMENT_BY_TYPE } from "../elements";
import {
  AlignField,
  ColorField,
  Field,
  Segmented,
  SpacingField,
  SwitchRow,
} from "./fields";
import { LinkInput } from "./link-input";
import { ProductPicker, ProductThumb } from "./product-picker";
import { EmailTextEditor } from "./text-editor";

type Ctx = {
  storeId: string | null | undefined;
  settings: EmailSettings;
};

type FormProps<T extends EmailBlock> = Ctx & {
  block: T;
  onChange: (patch: Partial<T>) => void;
};

/** The email's text, link and button colours, for the text colour picker. */
function emailColors(settings: EmailSettings) {
  return [settings.textColor, settings.linkColor, settings.buttonColor];
}

/** The Edit tab: settings for the selected block. */
export function BlockSettings({
  block,
  onChange,
  storeId,
  settings,
}: Ctx & {
  block: EmailBlock;
  onChange: (patch: Partial<EmailBlock>) => void;
}) {
  const ctx = { storeId, settings };
  const info = ELEMENT_BY_TYPE[block.type];
  const Icon = info.icon;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-muted-foreground" />
        {info.label}
      </div>

      <BlockForm block={block} onChange={onChange} {...ctx} />

      <Separator />

      <SpacingField
        value={block.padding ?? DEFAULT_SPACING[block.type]}
        onChange={(padding) => onChange({ padding })}
      />
      <ColorField
        label="Background"
        value={block.background ?? ""}
        fallback={settings.contentBackground}
        allowEmpty
        onChange={(background) => onChange({ background })}
      />
    </div>
  );
}

function BlockForm({
  block,
  onChange,
  ...ctx
}: Ctx & {
  block: EmailBlock;
  onChange: (patch: Partial<EmailBlock>) => void;
}) {
  // Each form gets its own block type; the patch goes back untyped.
  const change = onChange as (patch: object) => void;
  switch (block.type) {
    case "image":
      return <ImageForm block={block} onChange={change} {...ctx} />;
    case "images":
      return <ImagesForm block={block} onChange={change} {...ctx} />;
    case "text":
      return <TextForm block={block} onChange={change} {...ctx} />;
    case "button":
      return <ButtonForm block={block} onChange={change} {...ctx} />;
    case "product":
      return <ProductForm block={block} onChange={change} {...ctx} />;
    case "products":
      return <ProductsForm block={block} onChange={change} {...ctx} />;
    case "imageText":
      return <ImageTextForm block={block} onChange={change} {...ctx} />;
    case "video":
      return <VideoForm block={block} onChange={change} {...ctx} />;
    case "divider":
      return <DividerForm block={block} onChange={change} {...ctx} />;
    case "spacer":
      return <SpacerForm block={block} onChange={change} {...ctx} />;
    case "social":
      return <SocialForm block={block} onChange={change} {...ctx} />;
  }
}

// ── Pictures ───────────────────────────────────────────────

/** Picture, its description and where it links. */
function LinkedImageFields({
  image,
  onChange,
  storeId,
  aspectRatio = "hero",
}: {
  image: LinkedImage;
  onChange: (patch: Partial<LinkedImage>) => void;
  storeId: string | null | undefined;
  aspectRatio?: "hero" | "square";
}) {
  return (
    <div className="space-y-3">
      <CampaignImageUpload
        value={image.src || null}
        onChange={(src) => onChange({ src: src ?? "" })}
        aspectRatio={aspectRatio}
      />
      <Field
        label="Image description"
        hint="Shown when an inbox hides images, and read out to people who can't see them."
      >
        <Input
          value={image.alt}
          placeholder="e.g. A red gift box with a candle"
          onChange={(e) => onChange({ alt: e.target.value })}
          className="h-9 text-sm"
        />
      </Field>
      <Field label="Link">
        <LinkInput
          value={image.href}
          onChange={(href) => onChange({ href })}
          storeId={storeId}
        />
      </Field>
    </div>
  );
}

function ImageForm({ block, onChange, storeId }: FormProps<ImageBlock>) {
  return (
    <div className="space-y-4">
      <LinkedImageFields image={block} onChange={onChange} storeId={storeId} />
      <SwitchRow
        label="Edge to edge"
        checked={block.fullWidth}
        onChange={(fullWidth) => onChange({ fullWidth })}
      />
    </div>
  );
}

function ImagesForm({ block, onChange, storeId }: FormProps<ImagesBlock>) {
  const setColumns = (columns: 2 | 3) => {
    const images = [...block.images];
    while (images.length < columns) images.push({ src: "", alt: "", href: "" });
    onChange({ columns, images: images.slice(0, columns) });
  };
  const setImage = (i: number, patch: Partial<LinkedImage>) =>
    onChange({
      images: block.images.map((img, j) =>
        j === i ? { ...img, ...patch } : img,
      ),
    });

  return (
    <div className="space-y-4">
      <Field label="Pictures in the row">
        <Segmented
          ariaLabel="Pictures in the row"
          value={String(block.columns) as "2" | "3"}
          onChange={(v) => setColumns(Number(v) as 2 | 3)}
          options={[
            { value: "2", label: "Two" },
            { value: "3", label: "Three" },
          ]}
        />
      </Field>
      {block.images.slice(0, block.columns).map((img, i) => (
        <div key={i} className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Picture {i + 1}
          </p>
          <LinkedImageFields
            image={img}
            onChange={(patch) => setImage(i, patch)}
            storeId={storeId}
            aspectRatio="square"
          />
        </div>
      ))}
    </div>
  );
}

// ── Words and buttons ─────────────────────────────────────

function TextForm({
  block,
  onChange,
  storeId,
  settings,
}: FormProps<TextBlock>) {
  return (
    <div className="space-y-4">
      <EmailTextEditor
        value={block.html}
        onChange={(html) => onChange({ html })}
        storeId={storeId}
        colors={emailColors(settings)}
        paper={{
          background: block.background || settings.contentBackground,
          color: settings.textColor,
        }}
      />
      <AlignField
        value={block.align}
        onChange={(align) => onChange({ align })}
      />
    </div>
  );
}

function ButtonForm({
  block,
  onChange,
  storeId,
  settings,
}: FormProps<ButtonBlock>) {
  return (
    <div className="space-y-4">
      <Field label="Button text">
        <Input
          value={block.label}
          maxLength={60}
          onChange={(e) => onChange({ label: e.target.value })}
          className="h-9 text-sm"
        />
      </Field>
      <Field label="Link">
        <LinkInput
          value={block.href}
          onChange={(href) => onChange({ href })}
          storeId={storeId}
        />
      </Field>
      <AlignField
        value={block.align}
        onChange={(align) => onChange({ align })}
      />
      <div className="grid grid-cols-2 gap-3">
        <ColorField
          label="Button colour"
          value={block.color}
          fallback={settings.buttonColor}
          allowEmpty
          onChange={(color) => onChange({ color })}
        />
        <ColorField
          label="Text colour"
          value={block.textColor}
          onChange={(textColor) => onChange({ textColor })}
        />
      </div>
      <SwitchRow
        label="Rounded corners"
        checked={block.rounded}
        onChange={(rounded) => onChange({ rounded })}
      />
      <SwitchRow
        label="Full width"
        checked={block.fullWidth}
        onChange={(fullWidth) => onChange({ fullWidth })}
      />
    </div>
  );
}

// ── Products ──────────────────────────────────────────────

const PRICE_HINT =
  "The price is read from your website when the email is sent, sale prices included.";

function ProductForm({
  block,
  onChange,
  storeId,
  settings,
}: FormProps<ProductBlock>) {
  return (
    <div className="space-y-4">
      <Field label="Product">
        {block.productId ? (
          <div className="flex items-center gap-2 rounded-md border p-2">
            <ProductThumb
              imageUrl={block.preview?.imageUrl}
              name={block.preview?.name ?? ""}
            />
            <span className="min-w-0 flex-1 truncate text-sm">
              {block.preview?.name ?? "Product"}
            </span>
            <ProductPicker
              storeId={storeId}
              onPick={(p) =>
                onChange({
                  productId: p.id,
                  preview: { name: p.name, imageUrl: p.imageUrl },
                })
              }
            >
              <Button type="button" variant="ghost" size="sm">
                Change
              </Button>
            </ProductPicker>
          </div>
        ) : (
          <ProductPicker
            storeId={storeId}
            onPick={(p) =>
              onChange({
                productId: p.id,
                preview: { name: p.name, imageUrl: p.imageUrl },
              })
            }
          >
            <Button type="button" variant="outline" className="w-full">
              <Plus className="size-4" /> Pick a product
            </Button>
          </ProductPicker>
        )}
      </Field>
      <ProductCardFields
        block={block}
        onChange={onChange}
        settings={settings}
      />
    </div>
  );
}

function ProductsForm({
  block,
  onChange,
  storeId,
  settings,
}: FormProps<ProductsBlock>) {
  const ids = block.productIds;
  const previews = block.previews ?? {};

  const move = (i: number, by: -1 | 1) => {
    const next = [...ids];
    const j = i + by;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ productIds: next });
  };
  const remove = (id: string) => {
    const rest = { ...previews };
    delete rest[id];
    onChange({ productIds: ids.filter((x) => x !== id), previews: rest });
  };

  return (
    <div className="space-y-4">
      <Field
        label={`Products (${ids.length} of ${MAX_GRID_PRODUCTS})`}
        hint={ids.length === 1 ? "Add one more to fill the row." : undefined}
      >
        <div className="space-y-1.5">
          {ids.map((id, i) => (
            <div
              key={id}
              className="flex items-center gap-2 rounded-md border p-1.5"
            >
              <ProductThumb
                imageUrl={previews[id]?.imageUrl}
                name={previews[id]?.name ?? ""}
              />
              <span className="min-w-0 flex-1 truncate text-sm">
                {previews[id]?.name ?? "Product"}
              </span>
              <Button
                type="button"
                variant="ghost"
                className="size-7 p-0"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="Move up"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="size-7 p-0"
                onClick={() => move(i, 1)}
                disabled={i === ids.length - 1}
                aria-label="Move down"
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="size-7 p-0"
                onClick={() => remove(id)}
                aria-label="Remove"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ))}
          {ids.length < MAX_GRID_PRODUCTS && (
            <ProductPicker
              storeId={storeId}
              excludeIds={ids}
              onPick={(p) =>
                onChange({
                  productIds: [...ids, p.id],
                  previews: {
                    ...previews,
                    [p.id]: { name: p.name, imageUrl: p.imageUrl },
                  },
                })
              }
            >
              <Button type="button" variant="outline" className="w-full">
                <Plus className="size-4" /> Add a product
              </Button>
            </ProductPicker>
          )}
        </div>
      </Field>
      <Field
        label="Products in a row"
        hint={
          block.columns === 3
            ? "On phones, three in a row show one under another."
            : undefined
        }
      >
        <Segmented
          ariaLabel="Products in a row"
          value={String(block.columns) as "2" | "3"}
          onChange={(v) => onChange({ columns: Number(v) as 2 | 3 })}
          options={[
            { value: "2", label: "Two" },
            { value: "3", label: "Three" },
          ]}
        />
      </Field>
      <ProductCardFields
        block={block}
        onChange={onChange}
        settings={settings}
      />
    </div>
  );
}

function ProductCardFields({
  block,
  onChange,
  settings,
}: {
  block: ProductBlock | ProductsBlock;
  onChange: (patch: {
    showPrice?: boolean;
    buttonLabel?: string;
    buttonStyle?: ProductButtonStyle;
    buttonColor?: string;
    buttonTextColor?: string;
  }) => void;
  settings: EmailSettings;
}) {
  const colours = productButtonColours(block, settings);
  return (
    <>
      <div className="space-y-1.5">
        <SwitchRow
          label="Show the price"
          checked={block.showPrice}
          onChange={(showPrice) => onChange({ showPrice })}
        />
        {block.showPrice && (
          <p className="text-xs text-muted-foreground">{PRICE_HINT}</p>
        )}
      </div>
      <Field
        label="Button text"
        hint="Opens the product on your website. Leave empty for no button."
      >
        <Input
          value={block.buttonLabel}
          maxLength={40}
          onChange={(e) => onChange({ buttonLabel: e.target.value })}
          className="h-9 text-sm"
        />
      </Field>
      {block.buttonLabel.trim() && (
        <Field label="Show it as">
          <Segmented
            ariaLabel="Show it as"
            value={block.buttonStyle ?? "button"}
            onChange={(buttonStyle) => onChange({ buttonStyle })}
            options={[
              { value: "button", label: "Button" },
              {
                value: "link",
                label: "Caps link",
                title: "Small capitals, underlined, under the price",
              },
            ]}
          />
        </Field>
      )}
      {block.buttonLabel.trim() &&
        (block.buttonStyle === "link" ? (
          <ColorField
            label="Link colour"
            value={block.buttonColor ?? ""}
            fallback={settings.textColor}
            allowEmpty
            onChange={(buttonColor) => onChange({ buttonColor })}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <ColorField
              label="Button colour"
              value={block.buttonColor ?? ""}
              fallback={settings.buttonColor}
              allowEmpty
              onChange={(buttonColor) => onChange({ buttonColor })}
            />
            <ColorField
              label="Text colour"
              value={block.buttonTextColor ?? ""}
              fallback={colours.text}
              allowEmpty
              onChange={(buttonTextColor) => onChange({ buttonTextColor })}
            />
          </div>
        ))}
    </>
  );
}

// ── Picture with words ────────────────────────────────────

function ImageTextForm({
  block,
  onChange,
  storeId,
  settings,
}: FormProps<ImageTextBlock>) {
  return (
    <div className="space-y-4">
      <LinkedImageFields
        image={block.image}
        onChange={(patch) => onChange({ image: { ...block.image, ...patch } })}
        storeId={storeId}
        aspectRatio="square"
      />
      <Field label="Picture on the">
        <Segmented
          ariaLabel="Picture on the"
          value={block.imageSide}
          onChange={(imageSide) => onChange({ imageSide })}
          options={[
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
          ]}
        />
      </Field>
      <Field label="Words">
        <EmailTextEditor
          value={block.html}
          onChange={(html) => onChange({ html })}
          storeId={storeId}
          colors={emailColors(settings)}
          paper={{
            background: block.background || settings.contentBackground,
            color: settings.textColor,
          }}
        />
      </Field>
      <Field label="Button text" hint="Leave empty for no button.">
        <Input
          value={block.buttonLabel}
          maxLength={40}
          onChange={(e) => onChange({ buttonLabel: e.target.value })}
          className="h-9 text-sm"
        />
      </Field>
      {block.buttonLabel.trim() && (
        <Field label="Button link">
          <LinkInput
            value={block.buttonHref}
            onChange={(buttonHref) => onChange({ buttonHref })}
            storeId={storeId}
          />
        </Field>
      )}
    </div>
  );
}

// ── Video ─────────────────────────────────────────────────

function VideoForm({ block, onChange, storeId }: FormProps<VideoBlock>) {
  const axios = useAxiosAuth();
  const [making, setMaking] = useState(false);

  // Emails can't play video: a still with a play button opens it.
  const setStill = async (url: string | null) => {
    if (!url) return onChange({ still: "" });
    setMaking(true);
    try {
      const res = await axios.post("/api/campaigns/video-still", {
        storeId,
        imageUrl: url,
      });
      onChange({ still: res.data.data.url });
    } catch (err) {
      toast.error(getApiErrorMessage(err) || "Couldn't add the play button");
      onChange({ still: url });
    } finally {
      setMaking(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field
        label="Video link"
        hint="YouTube, Instagram, TikTok or your website. Emails can't play video, so the picture opens it."
      >
        <LinkInput
          value={block.videoUrl}
          onChange={(videoUrl) => onChange({ videoUrl })}
          storeId={storeId}
          placeholder="https://youtube.com/…"
        />
      </Field>
      <Field
        label="Picture"
        hint="A frame from the video. We add the play button."
      >
        <CampaignImageUpload
          value={block.still || null}
          onChange={setStill}
          label={making ? "Adding the play button…" : "Upload a picture"}
        />
      </Field>
      <Field label="Image description">
        <Input
          value={block.alt}
          placeholder="e.g. Watch: how the gift box is packed"
          onChange={(e) => onChange({ alt: e.target.value })}
          className="h-9 text-sm"
        />
      </Field>
    </div>
  );
}

// ── Lines and space ───────────────────────────────────────

function DividerForm({ block, onChange }: FormProps<DividerBlock>) {
  return (
    <div className="space-y-4">
      <ColorField
        label="Line colour"
        value={block.color}
        onChange={(color) => onChange({ color })}
      />
      <Field label="Thickness">
        <Segmented
          ariaLabel="Thickness"
          value={String(block.thickness)}
          onChange={(v) => onChange({ thickness: Number(v) })}
          options={[
            { value: "1", label: "Thin" },
            { value: "2", label: "Medium" },
            { value: "4", label: "Thick" },
          ]}
        />
      </Field>
    </div>
  );
}

function SpacerForm({ block, onChange }: FormProps<SpacerBlock>) {
  return (
    <Field label="Height">
      <Segmented
        ariaLabel="Height"
        value={String(block.height)}
        onChange={(v) => onChange({ height: Number(v) })}
        options={[
          { value: "16", label: "S" },
          { value: "24", label: "M" },
          { value: "40", label: "L" },
          { value: "64", label: "XL" },
        ]}
      />
    </Field>
  );
}

function SocialForm({ block, onChange }: FormProps<SocialBlock>) {
  return (
    <div className="space-y-4">
      <AlignField
        value={block.align}
        onChange={(align) => onChange({ align })}
      />
      <p className="text-xs text-muted-foreground">
        The icons and their links come from{" "}
        <Link
          href="/settings/email-configuration"
          target="_blank"
          className="underline underline-offset-2"
        >
          Email settings
        </Link>
        .
      </p>
    </div>
  );
}
