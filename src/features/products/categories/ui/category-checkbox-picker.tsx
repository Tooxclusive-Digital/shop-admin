/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { useFormContext } from "react-hook-form";

import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/shared/ui/form";
import { Checkbox } from "@/shared/ui/checkbox";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Category } from "../types/category.type";
import { FaPlus, FaMagnifyingGlass } from "react-icons/fa6";
import { useCategories } from "../hooks/use-categories";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import Loading from "@/shared/ui/loading";

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type CreateCategoryPayload = {
  name: string;
  slug: string;
  parentId: string | null;
  description: string | null;
  isActive: boolean;
  storeId: string;
};

type Props = {
  name: string; // e.g. "categoryIds"
  className?: string;

  onCreateCategory: (
    payload: CreateCategoryPayload,
    setError: (msg: string) => void,
  ) => Promise<any>;
};

export function CategoryCheckboxPicker({
  name,
  className,
  onCreateCategory,
}: Props) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { control, setValue } = useFormContext();
  const { categories, isLoading } = useCategories(
    session,
    axios,
    activeStoreId,
  );

  // Alphabetical rather than the API's own (position) order — the list
  // reads as scattered otherwise, with no way to predict where a given
  // category sits. localeCompare over a plain < so accented/case
  // differences sort the way a human expects.
  const sortedCategories = React.useMemo(
    () => [...categories].sort((a, b) => a.name.localeCompare(b.name)),
    [categories],
  );

  // ---- Search/filter ----
  const [search, setSearch] = React.useState("");
  const filteredCategories = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sortedCategories;
    return sortedCategories.filter((c) => c.name.toLowerCase().includes(q));
  }, [sortedCategories, search]);

  // ---- Add new category UI state ----
  const [showCreate, setShowCreate] = React.useState(false);
  const [createName, setCreateName] = React.useState("");
  const [createParentId, setCreateParentId] = React.useState<string | null>(
    null,
  );
  const [createError, setCreateError] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  const resetCreate = () => {
    setCreateName("");
    setCreateParentId(null);
    setCreateError(null);
  };

  if (isLoading) return <Loading />;

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const selectedIds = (field.value ?? []) as string[];

        const toggle = (id: string) => {
          const next = selectedIds.includes(id)
            ? selectedIds.filter((x) => x !== id)
            : [...selectedIds, id];

          field.onChange(next);
          setValue(name as any, next, {
            shouldValidate: true,
            shouldDirty: true,
          });
        };

        const handleCreate = async () => {
          setCreateError(null);

          const nameVal = createName.trim();
          if (!nameVal) {
            setCreateError("Collection name is required.");
            return;
          }

          setCreating(true);
          try {
            const payload: CreateCategoryPayload = {
              name: nameVal,
              slug: slugify(nameVal),
              parentId: createParentId,
              description: null,
              isActive: true,
              storeId: activeStoreId!,
            };

            const created = await onCreateCategory(payload, (msg) =>
              setCreateError(msg),
            );
            const newId = created?.id ?? created?.data?.id;

            if (newId) {
              const next = Array.from(new Set([...selectedIds, newId]));
              field.onChange(next);
              setValue(name as any, next, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }

            resetCreate();
            setShowCreate(false);
          } finally {
            setCreating(false);
          }
        };

        // Checked items pinned to the top of the list (still alphabetical
        // within each half) — so a pick made earlier, or one outside the
        // current search, doesn't get buried once there are enough
        // categories to scroll past.
        const orderedCategories = [...filteredCategories].sort((a, b) => {
          const aChecked = selectedIds.includes(a.id);
          const bChecked = selectedIds.includes(b.id);
          if (aChecked !== bChecked) return aChecked ? -1 : 1;
          return 0; // already alphabetical from filteredCategories
        });

        return (
          <FormItem className={className}>
            {/* Create panel */}
            {showCreate ? (
              <div className="rounded-md border p-3 space-y-3">
                <div className="grid grid-cols-1 gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-medium">Collection Name</div>
                    <Input
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      placeholder="e.g. Summer collection"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="text-sm font-medium">Parent collection</div>
                    <select
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      value={createParentId ?? ""}
                      onChange={(e) =>
                        setCreateParentId(
                          e.target.value ? e.target.value : null,
                        )
                      }
                    >
                      <option value="">No parent</option>
                      {sortedCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {createError ? (
                    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                      {createError}
                    </div>
                  ) : null}

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetCreate();
                        setShowCreate(false);
                      }}
                      disabled={creating}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleCreate}
                      disabled={creating}
                    >
                      {creating ? "Creating..." : "Create collection"}
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {categories.length > 0 ? (
              <div className="relative">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search collections..."
                  className="pl-9"
                  leftIcon={
                    <FaMagnifyingGlass className="pointer-events-none h-3.5 w-3.5 text-muted-foreground" />
                  }
                />
              </div>
            ) : null}

            <FormControl>
              <div className="max-h-72 overflow-auto border p-2 space-y-1 rounded-md">
                {isLoading ? (
                  <div className="px-2 py-2 text-sm text-muted-foreground">
                    Loading collections...
                  </div>
                ) : categories.length === 0 ? (
                  <div className="px-2 py-2 text-sm text-muted-foreground">
                    No collections found.
                  </div>
                ) : filteredCategories.length === 0 ? (
                  <div className="px-2 py-2 text-sm text-muted-foreground">
                    No collections match &quot;{search}&quot;.
                  </div>
                ) : (
                  orderedCategories.map((c: Category, i) => {
                    const checked = selectedIds.includes(c.id);
                    // Divider right where the pinned, checked run ends —
                    // only drawn when there's both a checked and an
                    // unchecked item on screen, so the grouping reads as
                    // deliberate rather than as an odd alphabetical break.
                    const prevChecked =
                      i > 0 && selectedIds.includes(orderedCategories[i - 1].id);
                    const showDivider = i > 0 && prevChecked && !checked;

                    return (
                      <React.Fragment key={c.id}>
                        {showDivider ? (
                          <div className="my-1 border-t" />
                        ) : null}
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => toggle(c.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggle(c.id);
                            }
                          }}
                          className="w-full flex items-center justify-between gap-3 px-2 py-1 hover:bg-muted/40 cursor-pointer rounded"
                        >
                          <div className="flex items-center gap-3">
                            <div onClick={(e) => e.stopPropagation()}>
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggle(c.id)}
                              />
                            </div>

                            <div className="text-left">
                              <div className="text-xs font-medium">
                                {c.name}
                              </div>
                            </div>
                          </div>

                          {!c.isActive ? (
                            <Badge variant="outline">Inactive</Badge>
                          ) : null}
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
              </div>
            </FormControl>

            <FormMessage />

            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0"
              onClick={() => {
                setShowCreate((v) => !v);
                setCreateError(null);
              }}
            >
              <FaPlus className="mr-2 h-3.5 w-3.5" />
              {showCreate ? "Close" : "Add new collection"}
            </Button>
          </FormItem>
        );
      }}
    />
  );
}
