/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { LayoutGroup, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { useEditing } from "../context/editing-context";
import {
  addable,
  groupName,
  groupOf,
  HERO,
  HERO_NAME,
  homeRows,
  isEditable,
  needsSetup,
  type HomeRow,
} from "../helpers/home-parts";
import type { SaveSections } from "./use-section";

const ICON =
  "rounded p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30";
const WORD =
  "w-12 shrink-0 rounded py-2 text-sm font-medium text-primary transition-colors hover:bg-muted";

/**
 * The home page as a list of its parts, in the order they show. A part
 * opens to be changed, moves up and down, or is hidden. The banner always
 * comes first.
 */
export function HomeList({
  sections,
  autosaveSections,
  themeKey,
  heroShown,
  onHeroShown,
  onShown,
}: {
  sections: any[];
  autosaveSections: SaveSections;
  themeKey?: string | null;
  heroShown: boolean;
  onHeroShown: (shown: boolean) => void;
  onShown: (row: HomeRow, shown: boolean) => void;
}) {
  const { homePart, setHomePart } = useEditing();
  const { bookingsEnabled } = useBookingsEnabled();
  const [moved, setMoved] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);

  const all = homeRows(sections, themeKey, bookingsEnabled);
  const rows = all.filter((r) => r.shown);
  const hidden = all.filter((r) => !r.shown);
  const canAdd = addable(sections, themeKey, bookingsEnabled);
  // Picked on the shop, but with nothing here to open.
  const picked = all.find((r) => r.part === homePart?.part);
  const stuck = picked && !isEditable(picked.type) ? picked : null;

  const open = (row: HomeRow) =>
    setHomePart({ group: groupOf(row.type), part: row.part });

  function move(at: number, dir: -1 | 1) {
    const row = rows[at];
    const target = rows[at + dir];
    if (!row || !target) return;
    // Lands next to the visible neighbour; hidden parts between them stay
    // where they are.
    const next = [...sections];
    const [item] = next.splice(row.index, 1);
    next.splice(target.index, 0, item);
    autosaveSections(next, { debounceMs: 0 });
    setMoved(row.key);
    window.setTimeout(() => setMoved((k) => (k === row.key ? null : k)), 700);
  }

  const name = (row: HomeRow) => (
    <>
      {row.name}
      {row.title ? (
        <span className="font-normal text-muted-foreground">
          {" "}
          · {row.title}
        </span>
      ) : null}
    </>
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="pb-2 text-sm text-muted-foreground">
          Pick a part to change it, or move it up and down the page.
        </p>
        <div className="flex items-center gap-1 border-b py-1">
          <button
            type="button"
            onClick={() => setHomePart({ group: HERO, part: HERO })}
            className={cn(
              "min-w-0 flex-1 truncate py-2.5 text-left text-sm font-medium hover:text-primary",
              !heroShown && "text-muted-foreground",
            )}
          >
            {HERO_NAME}
          </button>
          <button
            type="button"
            className={WORD}
            aria-label={`${heroShown ? "Hide" : "Show"} ${HERO_NAME}`}
            onClick={() => onHeroShown(!heroShown)}
          >
            {heroShown ? "Hide" : "Show"}
          </button>
        </div>

        <LayoutGroup>
          <ol>
            {rows.map((row, i) => (
              <motion.li
                key={row.key}
                layout
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                className={cn(
                  "flex items-center gap-1 border-b bg-card py-1 transition-colors duration-300",
                  (moved === row.key || stuck?.key === row.key) &&
                    "bg-primary/10",
                )}
              >
                {isEditable(row.type) ? (
                  <button
                    type="button"
                    onClick={() => open(row)}
                    className="min-w-0 flex-1 truncate py-2.5 text-left text-sm font-medium hover:text-primary"
                  >
                    {name(row)}
                  </button>
                ) : (
                  <span className="min-w-0 flex-1 truncate py-2.5 text-sm font-medium">
                    {name(row)}
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Move ${row.name} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className={ICON}
                >
                  <ChevronUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${row.name} down`}
                  disabled={i === rows.length - 1}
                  onClick={() => move(i, 1)}
                  className={ICON}
                >
                  <ChevronDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Hide ${row.name}`}
                  onClick={() => onShown(row, false)}
                  className={WORD}
                >
                  Hide
                </button>
              </motion.li>
            ))}
          </ol>
        </LayoutGroup>
        {stuck ? (
          <p className="pt-2 text-sm text-muted-foreground">
            {stuck.name} can be moved or hidden here. Its words and photos came
            with your design and can&apos;t be changed here.
          </p>
        ) : null}
      </div>

      {hidden.length ? (
        <div>
          <div className="pb-1 text-xs text-muted-foreground">
            Not on the page
          </div>
          <ul>
            {hidden.map((row) => {
              const setup = needsSetup(sections[row.index]);
              return (
                <li
                  key={row.key}
                  className="flex items-center gap-1 border-b py-1"
                >
                  <button
                    type="button"
                    disabled={!isEditable(row.type)}
                    onClick={() => open(row)}
                    className="min-w-0 flex-1 truncate py-2.5 text-left text-sm text-muted-foreground enabled:hover:text-primary"
                  >
                    {name(row)}
                  </button>
                  <button
                    type="button"
                    aria-label={`${setup ? "Set up" : "Show"} ${row.name}`}
                    onClick={() => (setup ? open(row) : onShown(row, true))}
                    className={cn(WORD, setup && "w-16")}
                  >
                    {setup ? "Set up" : "Show"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {canAdd.length ? (
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            aria-expanded={adding}
            onClick={() => setAdding((v) => !v)}
          >
            <Plus className="size-4" />
            Add something to this page
          </Button>
          {adding ? (
            <ul>
              {canAdd.map(({ group, hint }) => (
                <li key={group}>
                  <button
                    type="button"
                    onClick={() => setHomePart({ group })}
                    className="w-full border-b py-2.5 text-left hover:text-primary"
                  >
                    <span className="block text-sm font-medium">
                      {groupName(group)}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {hint}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
