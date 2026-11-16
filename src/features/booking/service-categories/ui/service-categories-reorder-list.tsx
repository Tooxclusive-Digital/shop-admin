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
import { useReorderServiceCategories } from "../hooks/use-service-categories";
import type { ServiceCategory } from "../types/service-category.type";

const DND_TYPE = "SERVICE_CATEGORY_ROW";

function moveItem<T>(arr: T[], from: number, to: number) {
  const copy = arr.slice();
  const [picked] = copy.splice(from, 1);
  copy.splice(to, 0, picked);
  return copy;
}

type RowProps = {
  item: ServiceCategory;
  index: number;
  moveRow: (from: number, to: number) => void;
  canDrag?: boolean;
  onDropSave?: () => void;
  onEdit: (category: ServiceCategory) => void;
};

function ReorderRow({
  item,
  index,
  moveRow,
  canDrag = true,
  onDropSave,
  onEdit,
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

      <TableCell className="py-2 font-medium text-[14.5px]">
        {item.name}
      </TableCell>

      <TableCell className="py-2 tabular-nums">{item.serviceCount}</TableCell>

      <TableCell className="py-2">
        <Badge variant={item.isActive ? "default" : "secondary"}>
          {item.isActive ? "Active" : "Inactive"}
        </Badge>
      </TableCell>

      <TableCell className="py-2" onClick={(e) => e.stopPropagation()}>
        {/* A category with services in it can't be deleted: move or
            delete those first, so the menu offers only Edit until then. */}
        <RowActions
          row={item}
          editHref={`/bookings/services/categories/${item.id}`}
          deleteEndpoint={`/api/booking/service-categories/${item.id}`}
          refetchKey={["booking-service-categories"]}
          canDelete={item.serviceCount === 0}
          deleteTitle="Delete this category?"
          deleteDescription={`${item.name} will be removed.`}
          successMessage="Category deleted"
          className="pr-0"
        />
      </TableCell>
    </TableRow>
  );
}

type Props = {
  categories: ServiceCategory[];
  onEdit: (category: ServiceCategory) => void;
};

export function ServiceCategoriesReorderList({ categories, onEdit }: Props) {
  const [localItems, setLocalItems] = useState<ServiceCategory[]>(categories);

  const {
    mutateAsync: reorderAsync,
    isPending,
    canReorder,
  } = useReorderServiceCategories();

  const lastGoodRef = useRef<ServiceCategory[] | null>(null);

  const syncFromItems = useEffectEvent((nextItems: ServiceCategory[]) => {
    setLocalItems(nextItems);
    lastGoodRef.current = nextItems;
  });

  useEffect(() => {
    syncFromItems(categories);
  }, [categories]);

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
    async (itemsToSave: ServiceCategory[]) => {
      if (!canReorder) return;

      const sig = itemsToSave.map((x) => x.id).join("|");
      if (sig === lastSavedSigRef.current) return;

      try {
        const payloadItems = itemsToSave.map((c, idx) => ({
          categoryId: c.id,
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
            <TableHead>Services</TableHead>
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
          {localItems.map((c, idx) => (
            <ReorderRow
              key={c.id}
              item={c}
              index={idx}
              moveRow={moveRow}
              canDrag={canReorder && !isPending}
              onDropSave={handleDropSave}
              onEdit={onEdit}
            />
          ))}
        </TableBody>
      </Table>
    </DndProvider>
  );
}
