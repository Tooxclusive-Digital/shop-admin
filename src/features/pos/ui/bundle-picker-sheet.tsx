"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";
import { getPosBundleApi } from "../api/pos.api";
import {
  optionKey,
  optionState,
  ownOptions,
  resolveBundle,
  sharedValues,
  unitsOf,
  type BundleDetail,
  type ResolvedBundle,
  type UnitPicks,
} from "../utils/bundle-picks";
import type { POSVariant } from "../types/pos.type";

type Props = {
  /** The bundle tile tapped; null keeps the sheet closed. */
  bundle: POSVariant | null;
  locationId: string | null;
  currency: string;
  onClose: () => void;
  onAdd: (bundle: POSVariant, picked: ResolvedBundle) => void;
};

/**
 * Picks for a bundle at the till: shared options once, then each unit of
 * each item, from what the bundle offers and the till's shop has in stock.
 */
export function BundlePickerSheet({
  bundle,
  locationId,
  currency,
  onClose,
  onAdd,
}: Props) {
  return (
    <Sheet open={!!bundle} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="flex h-full w-full flex-col gap-0 bg-card p-0 sm:max-w-[480px]">
        <SheetHeader className="shrink-0 border-b px-4 pt-6 pb-4">
          <SheetTitle>{bundle?.productName ?? "Bundle"}</SheetTitle>
        </SheetHeader>
        {bundle && locationId && (
          <BundlePicker
            key={bundle.bundleProductId}
            bundle={bundle}
            locationId={locationId}
            currency={currency}
            onAdd={onAdd}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function BundlePicker({
  bundle,
  locationId,
  currency,
  onAdd,
}: {
  bundle: POSVariant;
  locationId: string;
  currency: string;
  onAdd: Props["onAdd"];
}) {
  const axios = useAxiosAuth();
  const { money } = useFormatMoney();
  const [shared, setShared] = useState<Record<string, string>>({});
  const [picks, setPicks] = useState<UnitPicks>({});

  const { data: detail, isLoading, error } = useQuery<BundleDetail>({
    queryKey: ["pos", "bundle", bundle.bundleProductId, locationId],
    queryFn: () =>
      getPosBundleApi(axios, {
        bundleProductId: bundle.bundleProductId!,
        locationId,
      }),
    enabled: !!bundle.bundleProductId,
    staleTime: 15_000,
  });

  if (isLoading) return <Loading />;
  if (error || !detail || detail.components.length < 2) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted-foreground">
        This bundle can&apos;t be sold right now.
      </p>
    );
  }

  const units = unitsOf(detail);
  const resolved = resolveBundle(detail, shared, picks);

  const pickUnit = (unitId: string, name: string, value: string) =>
    setPicks((prev) => ({
      ...prev,
      [unitId]: { ...prev[unitId], [name]: value },
    }));

  return (
    <>
      <ScrollArea className="min-h-0 flex-1 px-4 py-3">
        <div className="space-y-5">
          {detail.sharedOptions.map((option) => (
            <div key={option.key} className="space-y-2">
              <p className="text-xs font-semibold">
                {option.name}{" "}
                <span className="font-normal text-muted-foreground">
                  (every item)
                </span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sharedValues(detail, option.key).map((value) => {
                  // Usable when every unit with this option can take it.
                  const usable = units.every((unit) => {
                    const attr = unit.item.attributes.find(
                      (a) => optionKey(a.name) === option.key,
                    );
                    return (
                      !attr ||
                      optionState(detail, unit, attr.name, value, shared, picks) ===
                        "in"
                    );
                  });
                  return (
                    <ValueButton
                      key={value}
                      label={value}
                      selected={shared[option.key] === value}
                      disabled={!usable}
                      onClick={() =>
                        setShared((prev) => ({ ...prev, [option.key]: value }))
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {units.map((unit) => {
            const options = ownOptions(detail, unit.item).filter(
              (a) => a.options.length > 1,
            );
            return (
              <div key={unit.id} className="space-y-2 border-t pt-4 first:border-t-0 first:pt-0">
                <p className="text-sm font-semibold">
                  {unit.item.name}
                  {unit.item.quantity > 1 && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      ({unit.index} of {unit.item.quantity})
                    </span>
                  )}
                </p>
                {options.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Nothing to choose.
                  </p>
                )}
                {options.map((attr) => (
                  <div key={attr.name} className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">{attr.name}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {attr.options.map((value) => {
                        const state = optionState(
                          detail,
                          unit,
                          attr.name,
                          value,
                          shared,
                          picks,
                        );
                        return (
                          <ValueButton
                            key={value}
                            label={value}
                            selected={picks[unit.id]?.[attr.name] === value}
                            disabled={state !== "in"}
                            struck={state === "out"}
                            onClick={() => pickUnit(unit.id, attr.name, value)}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <SheetFooter className="shrink-0 gap-2 border-t px-4 py-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Bundle price</span>
          <span className="font-bold">
            {resolved ? money(resolved.unitPrice, currency) : "Pick each item"}
          </span>
        </div>
        {resolved && resolved.separately > resolved.unitPrice && (
          <p className="text-right text-xs text-muted-foreground">
            {money(resolved.separately, currency)} separately
          </p>
        )}
        <Button
          type="button"
          disabled={!resolved}
          onClick={() => resolved && onAdd(bundle, resolved)}
        >
          Add to cart
        </Button>
      </SheetFooter>
    </>
  );
}

function ValueButton({
  label,
  selected,
  disabled,
  struck,
  onClick,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  struck?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={selected ? "default" : "outline"}
      disabled={disabled}
      onClick={onClick}
      className={cn("h-8 px-3 text-xs", struck && "line-through")}
    >
      {label}
    </Button>
  );
}
