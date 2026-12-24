"use client";

import {
  HUB_WORDS,
  hubNow,
  type HubExtra,
  type HubLink,
  type MattressHub,
} from "../helpers/mattress-hub-words";
import { LabeledInput, LabeledSwitch } from "../helpers/helpers";
import {
  AddButton,
  Fold,
  NOW,
  PictureField,
  setAt,
  TextField,
  without,
} from "./board-parts";
import { ProductField } from "./product-field";

const MAX_LINKS = 4;
const MAX_EXTRAS = 6;

/** "/collections/hubs/pillows" → "pillows" */
const collectionOf = (href: string) =>
  href.match(/^\/collections\/(?:hubs\/)?([^/?#]+)/)?.[1];

/**
 * The category page of the mattresses, where both are cut open side by
 * side. Its layers, prices, stock, reviews and questions are the
 * mattresses' own; this is the rest of what it says.
 */
export function MattressHubCard({
  hub = {},
  save,
}: {
  hub?: MattressHub;
  save: (changes: MattressHub, opts?: { debounceMs?: number }) => void;
}) {
  const now = hubNow(hub);
  const { extras, links } = now;
  const setExtra = (
    i: number,
    changes: Partial<HubExtra>,
    opts?: { debounceMs?: number },
  ) => save({ extras: setAt(extras, i, changes) }, opts);
  const setLink = (
    i: number,
    changes: Partial<HubLink>,
    opts?: { debounceMs?: number },
  ) => save({ more: { links: setAt(links, i, changes) } }, opts);

  return (
    <Fold
      title="Mattress category page"
      description={
        now.enabled
          ? "Two mattresses cut open, side by side"
          : "On the ordinary category page"
      }
    >
      <LabeledSwitch
        label="A page of its own"
        description="Off puts it back on the same page as every other category. It needs two mattresses with pages of their own."
        checked={now.enabled}
        onCheckedChange={(enabled) => save({ enabled }, NOW)}
      />

      <Fold small title="Words">
        <div className="text-[12px] text-muted-foreground">
          Leave one empty for the usual words.
        </div>
        <TextField
          label="Under the title"
          hint="“Press both to feel the difference.” follows it."
          placeholder={HUB_WORDS.text}
          value={hub.text}
          onChange={(text) => save({ text })}
        />
        <LabeledInput
          label="Over the room"
          placeholder={HUB_WORDS.room.title}
          value={hub.room?.title ?? ""}
          onChange={(title) => save({ room: { title } })}
        />
        <TextField
          label="Beside the room"
          placeholder={HUB_WORDS.room.text}
          value={hub.room?.text}
          onChange={(text) => save({ room: { text } })}
        />
        <LabeledInput
          label="Over the photos of each"
          placeholder={HUB_WORDS.insideTitle}
          value={hub.insideTitle ?? ""}
          onChange={(insideTitle) => save({ insideTitle })}
        />
      </Fold>

      <Fold small title="What goes with a mattress">
        <LabeledInput
          label="Heading"
          hint="{size} becomes the size being looked at."
          placeholder={HUB_WORDS.extrasTitle}
          value={hub.extrasTitle ?? ""}
          onChange={(extrasTitle) => save({ extrasTitle })}
        />
        <div className="text-[12px] text-muted-foreground">
          Everything in the category that isn&apos;t a mattress is shown.
          These come first, in this order.
        </div>
        {extras.map((extra, i) => (
          <Fold
            key={i}
            small
            title={extra.name || extra.slug || `Product ${i + 1}`}
            onRemove={() => save({ extras: without(extras, i) }, NOW)}
          >
            <ProductField
              label="Product"
              value={{ productSlug: extra.slug, productName: extra.name }}
              onChange={(p) =>
                setExtra(i, { slug: p.productSlug, name: p.productName }, NOW)
              }
            />
            <TextField
              label="A line about it"
              hint="Without one, the first line of its description."
              value={extra.text}
              onChange={(text) => setExtra(i, { text })}
            />
            <PictureField
              hint="Without one, the product's first photo."
              picture={extra.image}
              alt={extra.name ?? ""}
              onChange={(image) => setExtra(i, { image }, NOW)}
            />
          </Fold>
        ))}
        {extras.length < MAX_EXTRAS ? (
          <AddButton
            onClick={() => save({ extras: [...extras, { slug: "" }] }, NOW)}
          >
            Add product
          </AddButton>
        ) : null}
      </Fold>

      <Fold small title="Other categories">
        <LabeledInput
          label="Heading"
          placeholder="More in, and the category it sits in"
          value={hub.more?.title ?? ""}
          onChange={(title) => save({ more: { title } })}
        />
        {links.map((link, i) => (
          <Fold
            key={i}
            small
            title={link.label || `Category ${i + 1}`}
            onRemove={() => save({ more: { links: without(links, i) } }, NOW)}
          >
            <LabeledInput
              label="Name"
              value={link.label ?? ""}
              onChange={(label) => setLink(i, { label })}
            />
            <LabeledInput
              label="Link"
              placeholder="/collections/throws"
              hint="A category with nothing on sale isn't shown."
              value={
                link.href ??
                (link.collection ? `/collections/${link.collection}` : "")
              }
              onChange={(href) =>
                setLink(i, { href, collection: collectionOf(href) ?? "" })
              }
            />
            <PictureField
              picture={link.image}
              alt={link.label ?? ""}
              onChange={(image) => setLink(i, { image }, NOW)}
            />
          </Fold>
        ))}
        {links.length < MAX_LINKS ? (
          <AddButton
            onClick={() =>
              save({ more: { links: [...links, { label: "" }] } }, NOW)
            }
          >
            Add category
          </AddButton>
        ) : null}
      </Fold>
    </Fold>
  );
}
