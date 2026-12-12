"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { FormModal } from "@/shared/ui/form-modal";
import FormError from "@/shared/ui/form-error";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useStockCountActions } from "../hooks/use-stock-counts";

/**
 * Starts a count: where, and an optional note. The count itself is its
 * own page, opened as soon as it's started.
 */
export function NewCountModal({
  open,
  onClose,
  initialLocationId,
}: {
  open: boolean;
  onClose: () => void;
  /** The location the Inventory page was showing, when it's one of theirs. */
  initialLocationId?: string | null;
}) {
  const router = useRouter();
  const { storeLocations, currentLocation } = useStoreScope();
  const actions = useStockCountActions();
  // The location the Inventory page was on, else where they're working:
  // most counts are of the shop the person is standing in.
  const [locationId, setLocationId] = useState(
    (storeLocations.some((l) => l.id === initialLocationId)
      ? initialLocationId
      : null) ??
      currentLocation?.id ??
      storeLocations[0]?.id ??
      "",
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!locationId) {
      setError("Choose where you're counting.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const created = await actions.start({
        locationId,
        note: note.trim() || undefined,
      });
      router.push(`/inventory/counts/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <FormModal
      open={open}
      title="New stock count"
      onClose={onClose}
      onSubmit={onSubmit}
      isSubmitting={busy}
      submitLabel="Start count"
      contentClassName="max-w-md"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Location</label>
          <Select value={locationId} onValueChange={setLocationId}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {storeLocations.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium" htmlFor="count-note">
            Note (optional)
          </label>
          <Textarea
            id="count-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={255}
            placeholder="Month-end count, front shelves only…"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Count while the location is quiet: when you apply the count, each
          item&apos;s stock becomes what you counted.
        </p>
        {error && <FormError message={error} />}
      </div>
    </FormModal>
  );
}
