"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SectionHeading } from "@/shared/ui/section-heading";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  SPEC_GROUPS,
  SPEC_GROUP_OTHER,
  isKnownSpecGroup,
} from "../config/spec-groups";
import { useProductSpecs } from "../hooks/use-product-specs";
import type {
  PendingDimensionsImage,
  SpecDraft,
} from "../types/product-spec.type";
import { DimensionsDiagramField } from "./dimensions-diagram-field";

const newRow = (): SpecDraft => ({
  rowId: Math.random().toString(36).slice(2),
  group: "",
  label: "",
  value: "",
  unit: "",
});

/**
 * Specifications for one product: rows of group / label / value / unit.
 *
 * Saved to its own endpoint rather than through the product form, so it
 * needs a product that exists — on the create page there is no id yet
 * and the section explains that instead of silently dropping input.
 *
 * Specs are what make a spec table, a firmness scale or a layer list
 * appear on the storefront: the presence of a group decides, so there is
 * no template to pick. A product with none looks exactly as it does
 * today.
 */
export function ProductSpecsSection({
  productId,
  value,
  onChange,
  dimensionsImage,
  onDimensionsImageChange,
}: {
  /** Absent on the create page — there is no product to save against yet. */
  productId?: string;
  /**
   * Controlled mode, used by Add Product: rows live in the parent so it
   * can PUT them once the product exists and has an id. Without these
   * the section manages its own rows and saves them itself.
   */
  value?: SpecDraft[];
  onChange?: (rows: SpecDraft[]) => void;
  /** Controlled mode's dimensions diagram, attached by the parent too. */
  dimensionsImage?: PendingDimensionsImage | null;
  onDimensionsImageChange?: (next: PendingDimensionsImage | null) => void;
}) {
  const controlled = !!onChange;
  const { specs, isLoading: loadingSpecs, save } = useProductSpecs(productId);
  const isLoading = controlled ? false : loadingSpecs;

  // Edits only. Null means "untouched", so the server's rows show
  // through until the merchant changes something — derived rather than
  // copied into state by an effect, which would re-sync on every fetch
  // and fight whatever they were typing.
  const [edits, setEdits] = useState<SpecDraft[] | null>(null);

  const serverRows = useMemo<SpecDraft[]>(
    () =>
      specs.map((s) => ({
        rowId: s.id,
        group: s.group ?? "",
        label: s.label,
        value: s.value,
        unit: s.unit ?? "",
      })),
    [specs],
  );

  const list = controlled ? (value ?? []) : (edits ?? serverRows);

  const dirty = useMemo(() => {
    // In controlled mode the parent's own submit saves these, so there
    // is no second save button to show.
    if (controlled || edits === null) return false;
    const sig = (rs: SpecDraft[]) =>
      rs
        .map(
          (r) =>
            `${r.group.trim()}|${r.label.trim()}|${r.value.trim()}|${r.unit.trim()}`,
        )
        .join("~");
    return sig(serverRows) !== sig(edits);
  }, [controlled, edits, serverRows]);

  const setRows = (
    next: SpecDraft[] | ((prev: SpecDraft[]) => SpecDraft[]),
  ) => {
    if (controlled) {
      onChange!(typeof next === "function" ? next(value ?? []) : next);
      return;
    }
    setEdits((prev) =>
      typeof next === "function" ? next(prev ?? serverRows) : next,
    );
  };

  const patch = (rowId: string, field: keyof SpecDraft, next: string) =>
    setRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, [field]: next } : r)),
    );

  const move = (index: number, delta: number) =>
    setRows((prev) => {
      const copy = [...prev];
      const target = index + delta;
      if (target < 0 || target >= copy.length) return copy;
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  const onSave = async () => {
    // Blank rows are the natural state of a row you just added, so they
    // are dropped rather than failing the save.
    const filled = list.filter((r) => r.label.trim() && r.value.trim());

    const halfFilled = list.filter(
      (r) =>
        (r.label.trim() && !r.value.trim()) ||
        (!r.label.trim() && r.value.trim()),
    );
    if (halfFilled.length) {
      toast.error("Every spec needs both a label and a value.");
      return;
    }

    try {
      await save.mutateAsync(
        filled.map((r, i) => ({
          group: r.group.trim() || null,
          label: r.label.trim(),
          value: r.value.trim(),
          unit: r.unit.trim() || null,
          position: i + 1,
        })),
      );
      setEdits(null); // fall back through to the server's canonical rows
      toast.success(
        filled.length
          ? `Saved ${filled.length} spec${filled.length === 1 ? "" : "s"}`
          : "Specifications cleared",
      );
    } catch (e: unknown) {
      const message = (e as { response?: { data?: { message?: unknown } } })
        ?.response?.data?.message;
      toast.error(
        Array.isArray(message)
          ? message.join(", ")
          : typeof message === "string" && message
            ? message
            : "Could not save specifications.",
      );
    }
  };

  if (!productId && !controlled) {
    return (
      <div className="space-y-2">
        <SectionHeading>Specifications</SectionHeading>
        <p className="text-sm text-muted-foreground">
          Save the product first, then add its specifications here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <SectionHeading>Specifications</SectionHeading>
        {dirty && (
          <Button
            type="button"
            size="sm"
            onClick={onSave}
            disabled={save.isPending}
            isLoading={save.isPending}
          >
            Save specs
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Facts a shopper can compare — height, firmness, materials. Group related
        rows together and they render as a block on the storefront.
      </p>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading specifications…</p>
      ) : (
        <div className="space-y-2">
          {list.length > 0 && (
            <div className="hidden grid-cols-[1fr_1fr_1.5fr_80px_auto] gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid">
              <span>Group</span>
              <span>Label</span>
              <span>Value</span>
              <span>Unit</span>
              <span />
            </div>
          )}

          {list.map((row, index) => (
            <div
              key={row.rowId}
              className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1.5fr_80px_auto]"
            >
              {/* A known group selects directly; "Other" reveals a text
                  field so an unanticipated catalogue is not forced into
                  a group that renders wrongly. */}
              {row.group && !isKnownSpecGroup(row.group) ? (
                <div className="flex items-center gap-1">
                  <Input
                    value={row.group}
                    onChange={(e) => patch(row.rowId, "group", e.target.value)}
                    placeholder="Group name"
                    className="h-12"
                    autoFocus
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-12 shrink-0"
                    onClick={() => patch(row.rowId, "group", "")}
                    aria-label="Choose a standard group instead"
                  >
                    <X className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              ) : (
                <Select
                  value={row.group || undefined}
                  onValueChange={(next) =>
                    patch(
                      row.rowId,
                      "group",
                      // A space is enough to fail isKnownSpecGroup and
                      // flip this row into the free-text branch, without
                      // storing the sentinel itself.
                      next === SPEC_GROUP_OTHER ? " " : next,
                    )
                  }
                >
                  {/* The trigger sizes itself from data-[size] selectors,
                      which outrank a plain height class — hence the
                      important. */}
                  <SelectTrigger className="h-12! px-3">
                    <SelectValue placeholder="Group" />
                  </SelectTrigger>
                  <SelectContent>
                    {SPEC_GROUPS.map((g) => (
                      <SelectItem key={g.value} value={g.value}>
                        {g.label}
                      </SelectItem>
                    ))}
                    <SelectItem value={SPEC_GROUP_OTHER}>Other…</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Input
                value={row.label}
                onChange={(e) => patch(row.rowId, "label", e.target.value)}
                placeholder="Width"
                className="h-12"
              />
              <Input
                value={row.value}
                onChange={(e) => patch(row.rowId, "value", e.target.value)}
                placeholder="150"
                className="h-12"
              />
              <Input
                value={row.unit}
                onChange={(e) => patch(row.rowId, "unit", e.target.value)}
                placeholder="cm"
                className="h-12"
              />

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-12"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="Move up"
                >
                  <ChevronUp className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-12"
                  onClick={() => move(index, 1)}
                  disabled={index === list.length - 1}
                  aria-label="Move down"
                >
                  <ChevronDown className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-12"
                  onClick={() =>
                    setRows((prev) => prev.filter((r) => r.rowId !== row.rowId))
                  }
                  aria-label={`Remove ${row.label || "spec"}`}
                >
                  <Trash2 className="size-4 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRows((prev) => [...prev, newRow()])}
          >
            <Plus className="size-4" />
            Add spec
          </Button>
        </div>
      )}

      <DimensionsDiagramField
        productId={controlled ? undefined : productId}
        pending={dimensionsImage}
        onPendingChange={onDimensionsImageChange}
      />
    </div>
  );
}
