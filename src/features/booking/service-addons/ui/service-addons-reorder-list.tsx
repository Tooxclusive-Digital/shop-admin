"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { Badge } from "@/shared/ui/badge";
import { RowActions } from "@/shared/ui/row-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { cn } from "@/lib/utils";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { LuGripHorizontal } from "react-icons/lu";
import { moneyFormatter } from "@/shared/utils/format-money";
import { useReorderServiceAddons } from "../hooks/use-service-addons";
import type { ServiceAddon } from "../types/service-addon.type";

const DND_TYPE = "SERVICE_ADDON_ROW";

function moveItem<T>(arr: T[], from: number, to: number) {
  const copy = arr.slice();
  const [picked] = copy.splice(from, 1);
  copy.splice(to, 0, picked);
  return copy;
}

type RowProps = {
  item: ServiceAddon;
  index: number;
  moveRow: (from: number, to: number) => void;
  canDrag?: boolean;
  onDropSave?: () => void;
  onEdit: (addon: ServiceAddon) => void;
  requiresAddonName: string | null;
};

function ReorderRow({
  item,
  index,
  moveRow,
  canDrag = true,
  onDropSave,
  onEdit,
  requiresAddonName,
}: RowProps) {
  const ref = useRef<HTMLTableRowElement | null>(null);

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: DND_TYPE,
      item: { index, id: item.id },
      canDrag,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
      end: (_dragItem, monitor) => {
        if (monitor.didDrop()) onDropSave?.();
      },
    }),
    [index, item.id, canDrag, onDropSave],
  );

  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: DND_TYPE,
      hover: (dragItem: { index: number; id: string }) => {
        if (!ref.current) return;
        if (dragItem.index === index) return;
        moveRow(dragItem.index, index);
        dragItem.index = index;
      },
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) }),
    }),
    [index, moveRow],
  );

  const dragDropRef = useCallback(
    (node: HTMLTableRowElement | null) => {
      ref.current = node;
      drag(drop(node));
    },
    [drag, drop],
  );

  return (
    <TableRow
      ref={dragDropRef}
      onClick={() => onEdit(item)}
      className={cn(
        "cursor-pointer",
        isOver && "bg-muted/50",
        isDragging && "opacity-60",
      )}
    >
      <TableCell className="w-8 py-2" onClick={(e) => e.stopPropagation()}>
        <div
          className={cn(
            "flex items-center justify-center",
            canDrag ? "cursor-grab" : "opacity-40 cursor-not-allowed",
          )}
          title={canDrag ? "Drag to reorder" : "Reordering disabled"}
        >
          <LuGripHorizontal size={13} />
        </div>
      </TableCell>

      <TableCell className="py-2 font-medium text-[13.5px]">
        {item.name}
        {requiresAddonName && (
          <div className="text-xs font-normal text-muted-foreground">
            Requires: {requiresAddonName}
          </div>
        )}
      </TableCell>

      <TableCell className="py-2 tabular-nums">
        {moneyFormatter(item.currency).format(item.priceMinor / 100)}
      </TableCell>

      <TableCell className="py-2">
        <Badge variant={item.isActive ? "default" : "secondary"}>
          {item.isActive ? "Active" : "Inactive"}
        </Badge>
      </TableCell>

      <TableCell className="py-2" onClick={(e) => e.stopPropagation()}>
        <RowActions
          row={item}
          editHref={`/bookings/services/addons/${item.id}`}
          deleteEndpoint={`/api/booking/service-addons/${item.id}`}
          refetchKey={["booking-service-addons"]}
          deleteTitle="Delete this add-on?"
          deleteDescription={`${item.name} will be removed and will no longer be selectable on the storefront booking form.`}
          successMessage="Add-on deleted"
          className="pr-0"
        />
      </TableCell>
    </TableRow>
  );
}

type Props = {
  addons: ServiceAddon[];
  onEdit: (addon: ServiceAddon) => void;
};

export function ServiceAddonsReorderList({ addons, onEdit }: Props) {
  const [localItems, setLocalItems] = useState<ServiceAddon[]>(addons);

  const {
    mutateAsync: reorderAsync,
    isPending,
    canReorder,
  } = useReorderServiceAddons();

  const lastGoodRef = useRef<ServiceAddon[] | null>(null);

  const syncFromItems = useEffectEvent((nextItems: ServiceAddon[]) => {
    setLocalItems(nextItems);
    lastGoodRef.current = nextItems;
  });

  useEffect(() => {
    syncFromItems(addons);
  }, [addons]);

  const moveRow = useCallback((from: number, to: number) => {
    setLocalItems((prev) => moveItem(prev, from, to));
  }, []);

  const lastSavedSigRef = useRef<string>("");
  const signature = useMemo(
    () => localItems.map((x) => x.id).join("|"),
    [localItems],
  );

  useEffect(() => {
    if (!lastSavedSigRef.current && signature) {
      lastSavedSigRef.current = signature;
    }
  }, [signature]);

  const saveOrder = useCallback(
    async (itemsToSave: ServiceAddon[]) => {
      if (!canReorder) return;

      const sig = itemsToSave.map((x) => x.id).join("|");
      if (sig === lastSavedSigRef.current) return;

      try {
        const payloadItems = itemsToSave.map((a, idx) => ({
          addonId: a.id,
          sortOrder: idx,
        }));

        lastGoodRef.current = itemsToSave;
        await reorderAsync(payloadItems);
        lastSavedSigRef.current = sig;
      } catch (e) {
        if (lastGoodRef.current) setLocalItems(lastGoodRef.current);
        console.error("reorder failed", e);
      }
    },
    [canReorder, reorderAsync],
  );

  const handleDropSave = useCallback(() => {
    saveOrder(localItems).catch((e) => console.error(e));
  }, [localItems, saveOrder]);

  return (
    <DndProvider backend={HTML5Backend}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8" />
            <TableHead>Name</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">
              {!canReorder
                ? "Reorder disabled"
                : isPending
                  ? "Saving…"
                  : "Drag to reorder"}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {localItems.map((a, idx) => (
            <ReorderRow
              key={a.id}
              item={a}
              index={idx}
              moveRow={moveRow}
              canDrag={canReorder && !isPending}
              onDropSave={handleDropSave}
              onEdit={onEdit}
              requiresAddonName={
                a.requiresAddonId
                  ? (localItems.find((x) => x.id === a.requiresAddonId)?.name ??
                    null)
                  : null
              }
            />
          ))}
        </TableBody>
      </Table>
    </DndProvider>
  );
}
