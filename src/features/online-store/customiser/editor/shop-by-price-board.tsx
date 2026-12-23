/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  LabeledChoice,
  LabeledInput,
  LabeledSwitch,
  findSectionIndex,
} from "../helpers/helpers";
import { useStableKeys } from "./use-stable-keys";

const TYPE = "shopByPrice";
/** As many as the storefront splits by. */
const MAX_STEPS = 5;

/** An amount as typed. It is only saved once it is a number, and what is
 *  half typed stays in the box. */
function AmountInput({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (n: number) => void;
}) {
  const [text, setText] = React.useState(
    value ? value.toLocaleString("en") : "",
  );
  return (
    <Input
      inputMode="numeric"
      aria-label={label}
      value={text}
      placeholder="15,000"
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
        setText(digits ? Number(digits).toLocaleString("en") : "");
        onChange(Number(digits));
      }}
    />
  );
}

/** Balogun: the shop's products in groups by price, one at a time. */
export function ShopByPriceBoard({
  sections,
  autosaveSections,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const index = findSectionIndex(sections, TYPE);
  const section = index >= 0 ? sections[index] : null;
  const steps: number[] = Array.isArray(section?.steps) ? section.steps : [];
  const { keys, removeAt } = useStableKeys(steps.length);

  const patch = (changes: any, debounceMs?: number) =>
    autosaveSections(
      sections.map((s, i) => (i === index ? { ...s, ...changes } : s)),
      debounceMs === undefined ? undefined : { debounceMs },
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Shop by price</div>
          <div className="mt-1 text-xs text-muted-foreground">
            Your products in groups, such as under 15,000
          </div>
        </div>
        {section ? null : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              autosaveSections(
                [
                  ...sections,
                  {
                    id: crypto.randomUUID(),
                    type: TYPE,
                    enabled: true,
                    title: "Shop by price",
                    steps: [],
                    limit: 12,
                  },
                ],
                { debounceMs: 0 },
              )
            }
          >
            <Plus className="size-4" />
            Add
          </Button>
        )}
      </div>

      {section ? (
        <div className="space-y-3 rounded-lg border bg-card p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              Move it under Homepage order
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-7 text-muted-foreground hover:text-destructive"
              aria-label="Remove shop by price"
              onClick={() =>
                autosaveSections(
                  sections.filter((_, i) => i !== index),
                  { debounceMs: 0 },
                )
              }
            >
              <Trash2 className="size-4" />
            </Button>
          </div>

          <LabeledSwitch
            label="Show on homepage"
            checked={section.enabled !== false}
            onCheckedChange={(v) => patch({ enabled: v }, 0)}
          />
          <LabeledInput
            label="Title"
            value={section.title ?? ""}
            onChange={(v) => patch({ title: v })}
          />

          <div className="space-y-1.5">
            <div className="text-xs font-medium">Where each group ends</div>
            {steps.map((step, k) => (
              <div key={keys[k] ?? k} className="flex items-center gap-2">
                <AmountInput
                  value={step}
                  label={`Amount ${k + 1}`}
                  onChange={(n) =>
                    patch({ steps: steps.map((s, i) => (i === k ? n : s)) })
                  }
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove amount ${k + 1}`}
                  onClick={() => {
                    removeAt(k);
                    patch({ steps: steps.filter((_, i) => i !== k) }, 0);
                  }}
                >
                  <X className="size-4" />
                </Button>
              </div>
            ))}
            {steps.length < MAX_STEPS ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => patch({ steps: [...steps, 0] })}
              >
                <Plus className="size-4" />
                Add amount
              </Button>
            ) : null}
            <div className="text-[12px] text-muted-foreground">
              {steps.length
                ? "15,000 and 30,000 make three: under 15,000, 15,000 to 30,000, and over. A group with no products is left out."
                : "Worked out from your own prices until you add an amount."}
            </div>
          </div>

          <LabeledChoice<string>
            label="Products in each group"
            value={String(section.limit ?? 12)}
            options={[
              { value: "6", label: "6" },
              { value: "12", label: "12" },
              { value: "18", label: "18" },
            ]}
            onChange={(v) => patch({ limit: Number(v) }, 0)}
          />
        </div>
      ) : null}
    </div>
  );
}
