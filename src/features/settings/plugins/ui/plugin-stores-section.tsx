"use client";

import { toast } from "sonner";
import { Switch } from "@/shared/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { getApiErrorMessage } from "@/shared/lib/get-api-error-message";
import type { PluginRow } from "../types/plugin.type";
import { STORE_MINIMUMS, STORES_HINT } from "../config/plugin-stores";
import { DeliveryProofSelect } from "@/features/deliveries/ui/delivery-proof-select";
import {
  usePluginStores,
  useSetPluginStore,
  type PluginStore,
} from "../hooks/use-plugin-stores";
import { PluginSection } from "./plugin-section";

/**
 * Which stores have a plugin turned on store by store, and each store's
 * own choice: Bought by's minimum, Deliveries' way riders confirm. A
 * store with no choice saved has it. With one store there's nothing to
 * switch: Reviews hides the section, Bought by and Deliveries keep it
 * for their choice.
 */
export function PluginStoresSection({ plugin }: { plugin: PluginRow }) {
  const { data: stores } = usePluginStores(plugin.key, plugin.enabled);
  const setStore = useSetPluginStore(plugin.key);
  const minimum = STORE_MINIMUMS[plugin.key];

  if (!plugin.enabled) {
    return (
      <PluginSection id="stores" title="Stores">
        <p className="text-sm text-muted-foreground">
          Activate {plugin.label} to choose its stores.
        </p>
      </PluginSection>
    );
  }
  if (!stores?.length) return null;

  const canSwitch = stores.length > 1;
  const proof = plugin.key === "deliveries";
  if (!canSwitch && !minimum && !proof) return null;

  const save = (
    store: PluginStore,
    change: { enabled?: boolean; minimum?: number },
  ) =>
    setStore.mutate(
      { storeId: store.storeId, ...change },
      {
        onSuccess: () =>
          toast.success(
            change.minimum !== undefined
              ? `${store.name}: shows from ${change.minimum} ${minimum?.unit}`
              : `${plugin.label} ${change.enabled ? "on" : "off"} at ${store.name}`,
          ),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );

  return (
    <PluginSection id="stores" title="Stores">
      {STORES_HINT[plugin.key] ? (
        <p className="max-w-prose text-[13px] leading-5 text-muted-foreground">
          {STORES_HINT[plugin.key]}
        </p>
      ) : null}
      <ul className="divide-y rounded-md border">
        {stores.map((store) => {
          const busy =
            setStore.isPending && setStore.variables?.storeId === store.storeId;
          return (
            <li
              key={store.storeId}
              className="flex items-center justify-between gap-4 px-4 py-3"
            >
              <span className="min-w-0 truncate text-sm text-foreground">
                {store.name}
              </span>
              <div className="flex shrink-0 items-center gap-3">
                {minimum && store.minimum !== null ? (
                  <Select
                    value={String(store.minimum)}
                    onValueChange={(v) => save(store, { minimum: Number(v) })}
                    disabled={busy || !store.enabled}
                  >
                    <SelectTrigger
                      className="h-9 w-36"
                      aria-label={`${store.name}: show from`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {minimum.options.map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n} {minimum.unit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
                {proof ? (
                  <DeliveryProofSelect
                    storeId={store.storeId}
                    storeName={store.name}
                    disabled={busy || !store.enabled}
                  />
                ) : null}
                {canSwitch ? (
                  <Switch
                    checked={store.enabled}
                    disabled={busy}
                    aria-label={`${plugin.label} at ${store.name}`}
                    onCheckedChange={(checked) =>
                      save(store, { enabled: !!checked })
                    }
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </PluginSection>
  );
}
