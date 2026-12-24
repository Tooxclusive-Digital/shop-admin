/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useAutosaveDraft } from "../context/autosave-context";
import {
  deepMerge,
  LabeledChoice,
  LabeledInput,
  LabeledSwitch,
  Panel,
} from "../helpers/helpers";
import {
  mattressPagesOf,
  wordPlaces,
  type MattressEntry,
} from "../helpers/mattress-pages";
import { useShopPicture } from "../hooks/use-shop-picture";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  AddButton,
  FEELS,
  feelOf,
  Fold,
  NOW,
  PictureField,
  PicturePicker,
  RemoveButton,
  setAt,
  sizeOf,
  TextField,
  without,
  type Feel,
  type Picture,
} from "./board-parts";
import { LookPhoto } from "./look-photo";
import { MattressHubCard } from "./mattress-hub-card";

/**
 * The mattresses' own pages. Prices, sizes on sale, stock, photos of the
 * whole gallery and reviews come from the product; this holds the words,
 * the chosen pictures and the drawings. The storefront reads the same
 * shape (mattress-page.types.ts).
 */

type Opts = { debounceMs?: number };
type Save = (changes: any, opts?: Opts) => void;

/** As many as the page shows large. */
const MAX_PHOTOS = 4;

/** A list of two-part entries: a fact, a question, a layer. */
function Pairs({
  title,
  hint,
  items,
  keys: [first, second],
  names: [firstName, secondName],
  long,
  max = 10,
  fixed,
  addLabel,
  onChange,
}: {
  title: string;
  hint?: string;
  items: any[];
  keys: [string, string];
  /** What the two parts are called. */
  names: [string, string];
  /** The second part is a paragraph. */
  long?: boolean;
  max?: number;
  /** The number of entries is set by something else on the page. */
  fixed?: boolean;
  addLabel?: string;
  onChange: (next: any[], opts?: Opts) => void;
}) {
  const Second = long ? Textarea : Input;
  return (
    <div className="space-y-2">
      <div>
        <div className="text-xs font-medium">{title}</div>
        {hint ? (
          <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>
        ) : null}
      </div>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-1">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Input
              aria-label={`${firstName} ${i + 1}`}
              placeholder={firstName}
              value={item[first] ?? ""}
              onChange={(e) =>
                onChange(setAt(items, i, { [first]: e.target.value }))
              }
            />
            <Second
              aria-label={`${secondName} ${i + 1}`}
              placeholder={secondName}
              value={item[second] ?? ""}
              onChange={(
                e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
              ) => onChange(setAt(items, i, { [second]: e.target.value }))}
            />
          </div>
          {fixed ? null : (
            <RemoveButton
              label={`Remove ${item[first] || `${firstName} ${i + 1}`}`}
              onClick={() => onChange(without(items, i), NOW)}
            />
          )}
        </div>
      ))}
      {!fixed && items.length < max ? (
        <AddButton
          onClick={() =>
            onChange([...items, { [first]: "", [second]: "" }], NOW)
          }
        >
          {addLabel ?? "Add"}
        </AddButton>
      ) : null}
    </div>
  );
}

/** "Built to Last — unlike most mattresses…" as its two halves. */
const split = (line: string) => {
  const [label, ...rest] = line.split(/\s+[—–]\s+/);
  return { label, text: rest.join(" — ") };
};
const join = (r: { label: string; text: string }) =>
  r.text ? `${r.label} — ${r.text}` : r.label;

/** Layers, zones, reasons and questions. */
function Words({
  sections,
  onChange,
}: {
  sections: any[];
  onChange: (next: any[], opts?: Opts) => void;
}) {
  const at = wordPlaces(sections);
  const set = (i: number, changes: any, opts?: Opts) =>
    onChange(setAt(sections, i, changes), opts);
  const layers = sections[at.layers];
  const zones = sections[at.zones];
  const reasons = sections[at.reasons];
  const faq = sections[at.faq];

  return (
    <>
      {layers ? (
        <Fold small title="Layers">
          <LabeledInput
            label="Heading"
            value={layers.heading ?? ""}
            onChange={(v) => set(at.layers, { heading: v })}
          />
          <TextField
            label="Text"
            rows={3}
            value={layers.body?.[0]}
            onChange={(v) =>
              set(at.layers, { body: [v, ...(layers.body ?? []).slice(1)] })
            }
          />
          <Pairs
            title="Layers, from the top down"
            hint="A dash splits a layer's name from a few words about it: Natural Latex — breathable."
            fixed
            long
            items={layers.steps}
            keys={["label", "description"]}
            names={["Layer", "What layer it is, in full"]}
            onChange={(steps) => set(at.layers, { steps })}
          />
          {zones ? (
            <Pairs
              title="Zones the layers fall into"
              fixed
              long
              items={zones.steps}
              keys={["label", "description"]}
              names={["Zone", "What the zone does"]}
              onChange={(steps) => set(at.zones, { steps })}
            />
          ) : null}
        </Fold>
      ) : null}
      {reasons ? (
        <Fold small title="Reasons to choose it">
          <LabeledInput
            label="Heading"
            value={reasons.heading ?? ""}
            onChange={(v) => set(at.reasons, { heading: v })}
          />
          <Pairs
            title="Reasons"
            long
            max={6}
            addLabel="Add reason"
            items={(reasons.body ?? []).map(split)}
            keys={["label", "text"]}
            names={["Reason", "What it means"]}
            onChange={(next, opts) =>
              set(at.reasons, { body: next.map(join) }, opts)
            }
          />
        </Fold>
      ) : null}
      {faq ? (
        <Fold small title="Questions">
          <LabeledInput
            label="Heading"
            value={faq.heading ?? ""}
            onChange={(v) => set(at.faq, { heading: v })}
          />
          <Pairs
            title="Questions and answers"
            long
            max={12}
            addLabel="Add question"
            items={faq.items ?? []}
            keys={["question", "answer"]}
            names={["Question", "Answer"]}
            onChange={(items, opts) => set(at.faq, { items }, opts)}
          />
        </Fold>
      ) : null}
    </>
  );
}

function MattressCard({
  slug,
  page,
  sections,
  save,
  saveSections,
}: MattressEntry & {
  save: Save;
  saveSections: (next: any[], opts?: Opts) => void;
}) {
  const shopPicture = useShopPicture();
  const name = page.name || slug;
  const on = page.enabled !== false;
  const photos: Picture[] = page.photos ?? [];
  const layers = page.layers;
  const pulled = shopPicture(layers?.image?.src);
  const steps: any[] = sections[wordPlaces(sections).layers]?.steps ?? [];

  return (
    <Fold
      title={name}
      description={on ? "Has a page of its own" : "On the ordinary page"}
    >
      <LabeledSwitch
        label="A page of its own"
        description="Off puts it back on the same page as every other product."
        checked={on}
        onCheckedChange={(v) => save({ enabled: v }, NOW)}
      />

      <Fold small title="Top of the page">
        <LabeledInput
          label="Short name"
          hint="Used where the mattresses are compared. The full name is the product's."
          value={page.name ?? ""}
          onChange={(v) => save({ name: v })}
        />
        <TextField
          label="Text under the name"
          value={page.text}
          onChange={(v) => save({ text: v })}
        />
        <LabeledChoice<"light" | "dark">
          label="Colour"
          value={page.look === "dark" ? "dark" : "light"}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          onChange={(look) => save({ look }, NOW)}
        />
        <PictureField
          hint={
            page.look === "dark"
              ? "A photo. It runs to the edge of the screen."
              : "The bed cut out of its background, standing on the bottom edge."
          }
          picture={page.hero}
          alt={`The ${name} mattress`}
          onChange={(hero) => save({ hero }, NOW)}
        />
      </Fold>

      <Fold small title="How it feels">
        <LabeledChoice<Feel>
          label="Firmness"
          value={feelOf(page.feel?.sink)}
          options={FEELS.map(({ value, label }) => ({ value, label }))}
          onChange={(v) => {
            const feel = FEELS.find((f) => f.value === v)!;
            save({ feel: { firmness: feel.label, sink: feel.sink } }, NOW);
          }}
        />
        <LabeledInput
          label="In words"
          value={page.feel?.text ?? ""}
          onChange={(v) => save({ feel: { text: v } })}
        />
      </Fold>

      <Fold small title="Pictures">
        <PictureField
          label="Pulled apart"
          hint="See-through, so it sits on the page's colour."
          picture={layers?.image}
          alt={`The ${name} pulled apart into its layers`}
          onChange={async (image) => {
            const size = await sizeOf(shopPicture(image.src));
            save({ layers: { image: { ...image, ...size } } }, NOW);
          }}
        />
        {pulled && layers?.dots?.length ? (
          <div className="space-y-1.5">
            <LookPhoto
              key={pulled}
              src={pulled}
              dots={layers.dots.map((dot: any, k: number) => ({
                key: k,
                label: steps[k]?.label
                  ? split(steps[k].label).label
                  : `Layer ${k + 1}`,
                x: dot.x,
                y: dot.y,
              }))}
              onMove={(k, spot) =>
                save(
                  { layers: { dots: setAt(layers.dots, k, spot) } },
                  { debounceMs: 300 },
                )
              }
            />
            <div className="text-[12px] text-muted-foreground">
              Drag each number onto its layer.
            </div>
          </div>
        ) : null}
        <PictureField
          label="Close-up"
          hint="Over its column where the mattresses are compared."
          picture={page.closeUp}
          alt={`The side of the ${name}`}
          onChange={(closeUp) => save({ closeUp }, NOW)}
        />
        <PictureField
          label="On the mattress category page"
          hint={`Without one, ${page.look === "dark" ? "the photo at the top of its page" : "photo 2 below"}.`}
          picture={page.categoryPhoto}
          alt={`The ${name} mattress`}
          onChange={(categoryPhoto) => save({ categoryPhoto }, NOW)}
        />
        <div className="space-y-2">
          <div>
            <div className="text-xs font-medium">Up close</div>
            <div className="mt-0.5 text-[12px] text-muted-foreground">
              Shown large, the first the largest. The rest of the
              product&apos;s photos open from a link beside them.
            </div>
          </div>
          {photos.map((photo, i) => (
            <div key={i} className="flex items-end gap-1">
              <div className="min-w-0 flex-1">
                <PictureField
                  label={`Photo ${i + 1}`}
                  picture={photo}
                  alt={`the ${name}`}
                  onChange={(next) =>
                    save({ photos: setAt(photos, i, next) }, NOW)
                  }
                />
              </div>
              <div className="mb-4">
                <RemoveButton
                  label={`Remove photo ${i + 1}`}
                  onClick={() => save({ photos: without(photos, i) }, NOW)}
                />
              </div>
            </div>
          ))}
          {photos.length < MAX_PHOTOS ? (
            <AddButton
              onClick={() => save({ photos: [...photos, { src: "" }] }, NOW)}
            >
              Add photo
            </AddButton>
          ) : null}
        </div>
        <LabeledChoice<"tufts" | "waves">
          label="Stitching on the top"
          hint="For the drawing beside the sizes."
          value={page.quilting === "waves" ? "waves" : "tufts"}
          options={[
            { value: "tufts", label: "Tufts" },
            { value: "waves", label: "Waves" },
          ]}
          onChange={(quilting) => save({ quilting }, NOW)}
        />
      </Fold>

      <Fold small title="Facts and specifications">
        <Pairs
          title="What sets it apart"
          hint="Compared line by line, so give every mattress the same labels."
          addLabel="Add fact"
          max={6}
          items={page.facts ?? []}
          keys={["label", "value"]}
          names={["Label", "Fact"]}
          onChange={(facts, opts) => save({ facts }, opts)}
        />
        <Pairs
          title="Under the sizes"
          hint="Care comes from the product itself."
          addLabel="Add row"
          items={page.specs ?? []}
          keys={["label", "value"]}
          names={["Label", "Detail"]}
          onChange={(specs, opts) => save({ specs }, opts)}
        />
      </Fold>

      <Words sections={sections} onChange={saveSections} />
    </Fold>
  );
}

const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));

function SharedCard({
  range,
  mattresses,
  save,
}: {
  range: any;
  mattresses: MattressEntry[];
  save: Save;
}) {
  const sizes: any[] = range.sizes ?? [];
  const needs: any[] = range.compare?.needs ?? [];
  const setSize = (i: number, changes: any) =>
    save({ sizes: setAt(sizes, i, changes) });
  const setNeed = (i: number, changes: any, opts?: Opts) =>
    save({ compare: { needs: setAt(needs, i, changes) } }, opts);

  return (
    <Fold
      title="On every mattress page"
      description="Sizes, how they compare, and your stores"
    >
      <Fold small title="Sizes">
        <div className="text-[12px] text-muted-foreground">
          Name each one as the products do. Width and length are in centimetres.
        </div>
        {sizes.map((size, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Input
              aria-label={`Name of size ${i + 1}`}
              className="min-w-0 flex-[2]"
              value={size.name ?? ""}
              onChange={(e) => setSize(i, { name: e.target.value })}
            />
            <Input
              aria-label={`Width of ${size.name || `size ${i + 1}`}`}
              inputMode="numeric"
              className="min-w-0 flex-1 px-2"
              value={size.width || ""}
              onChange={(e) => setSize(i, { width: num(e.target.value) })}
            />
            <Input
              aria-label={`Length of ${size.name || `size ${i + 1}`}`}
              inputMode="numeric"
              className="min-w-0 flex-1 px-2"
              value={size.length || ""}
              onChange={(e) => setSize(i, { length: num(e.target.value) })}
            />
            <Input
              aria-label={`${size.name || `Size ${i + 1}`} in feet`}
              className="min-w-0 flex-1 px-2"
              placeholder="6 × 6"
              value={size.feet ?? ""}
              onChange={(e) => setSize(i, { feet: e.target.value })}
            />
            <RemoveButton
              label={`Remove ${size.name || `size ${i + 1}`}`}
              onClick={() => save({ sizes: without(sizes, i) }, NOW)}
            />
          </div>
        ))}
        {sizes.length < 16 ? (
          <AddButton
            onClick={() =>
              save(
                {
                  sizes: [
                    ...sizes,
                    { name: "", width: 0, length: 0, feet: "" },
                  ],
                },
                NOW,
              )
            }
          >
            Add size
          </AddButton>
        ) : null}
      </Fold>

      <Fold small title="Which one is right">
        <LabeledInput
          label="Question"
          value={range.compare?.question ?? ""}
          onChange={(v) => save({ compare: { question: v } })}
        />
        {needs.map((need, i) => (
          <Fold
            key={i}
            small
            title={need.label || `Answer ${i + 1}`}
            onRemove={() =>
              save({ compare: { needs: without(needs, i) } }, NOW)
            }
          >
            <LabeledInput
              label="Answer"
              value={need.label ?? ""}
              onChange={(v) => setNeed(i, { label: v })}
            />
            <LabeledChoice
              label="Points to"
              value={need.slug ?? ""}
              options={[
                ...mattresses.map((m) => ({
                  value: m.slug,
                  label: m.page.name || m.slug,
                })),
                { value: "", label: "The cheaper one" },
              ]}
              onChange={(slug) => setNeed(i, { slug: slug || undefined }, NOW)}
            />
            {need.slug ? (
              <TextField
                label="Why"
                value={need.text}
                onChange={(v) => setNeed(i, { text: v })}
              />
            ) : null}
          </Fold>
        ))}
        {needs.length < 8 ? (
          <AddButton
            onClick={() =>
              save(
                {
                  compare: {
                    needs: [
                      ...needs,
                      { label: "", slug: mattresses[0]?.slug, text: "" },
                    ],
                  },
                },
                NOW,
              )
            }
          >
            Add answer
          </AddButton>
        ) : null}
        <TextField
          label="The same on both"
          value={range.compare?.same}
          onChange={(v) => save({ compare: { same: v } })}
        />
      </Fold>

      <LabeledInput
        label="Heading over your stores"
        hint="Their addresses come from the Our Stores page."
        value={range.storesTitle ?? ""}
        onChange={(v) => save({ storesTitle: v })}
      />
    </Fold>
  );
}

/** Shows only for a shop whose mattresses have pages of their own. */
export function MattressPagesEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const { range, mattresses } = mattressPagesOf(resolved, draft);
  if (!mattresses.length) return null;

  const save = (product: any, opts: Opts = { debounceMs: 500 }) => {
    setDraft((d) => ({
      ...d,
      mattressPages: deepMerge(d.mattressPages ?? {}, product),
    }));
    autosave({ pages: { product } }, opts);
  };

  return (
    <Panel
      title="Mattress pages"
      description="These mattresses have a page of their own. Prices, stock and reviews come from the product."
    >
      <PicturePicker>
        <div className="space-y-2.5 pt-3">
          {mattresses.map((m) => (
            <MattressCard
              key={m.slug}
              {...m}
              save={(mattress, opts) =>
                save({ bySlug: { [m.slug]: { mattress } } }, opts)
              }
              saveSections={(sections, opts) =>
                save({ bySlug: { [m.slug]: { sections } } }, opts)
              }
            />
          ))}
          <SharedCard
            range={range}
            mattresses={mattresses}
            save={(changes, opts) => save({ mattresses: changes }, opts)}
          />
          <MattressHubCard
            hub={range.hub}
            save={(hub, opts) => save({ mattresses: { hub } }, opts)}
          />
        </div>
      </PicturePicker>
    </Panel>
  );
}
