"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Plus, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/shared/ui/drawer";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { PipelineSummary } from "../types/pipeline.type";

type Props = {
  pipelines: PipelineSummary[];
  currentId: string;
  storeName: string;
  currency?: string;
  canManage: boolean;
  onPick: (pipelineId: string) => void;
};

const deals = (n: number) => `${n} ${n === 1 ? "deal" : "deals"}`;

/**
 * Which of the store's pipelines the board shows, beside the title: each
 * with its live deals, then New pipeline and Manage pipelines for people
 * who change pipelines.
 */
export function PipelineSwitcher({
  pipelines,
  currentId,
  storeName,
  currency,
  canManage,
  onPick,
}: Props) {
  const { wholeFromMinor } = useFormatMoney();
  const current = pipelines.find((p) => p.id === currentId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="inline-flex h-[38px] max-w-[260px] items-center gap-2 rounded-md border bg-background px-3 text-sm font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-primary"
        >
          <span className="truncate">{current?.name ?? "Pipeline"}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {storeName}&apos;s pipelines
        </DropdownMenuLabel>
        {pipelines.map((p) => {
          const picked = p.id === currentId;
          return (
            <DropdownMenuItem
              key={p.id}
              onSelect={() => onPick(p.id)}
              className={cn("items-start gap-2.5 py-2", picked && "bg-muted")}
            >
              <span className="mt-0.5 flex size-4 shrink-0 justify-center text-primary">
                {picked && <Check className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block text-[12.5px] text-muted-foreground">
                  {deals(p.liveDealCount)} ·{" "}
                  {wholeFromMinor(p.liveTotalMinor, currency)}
                </span>
              </span>
            </DropdownMenuItem>
          );
        })}
        {canManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/sales/pipeline/new">
                <Plus />
                New pipeline…
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/sales/pipeline/settings?pipeline=${currentId}`}>
                <Settings2 />
                Manage pipelines
              </Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The phone's version, as in the mockup: a full-width button above the
 * stage tabs, opening the pipelines as a sheet from the bottom.
 */
export function PhonePipelineSwitcher({
  pipelines,
  currentId,
  currency,
  canManage,
  onPick,
}: Omit<Props, "storeName">) {
  const { wholeFromMinor } = useFormatMoney();
  const [open, setOpen] = useState(false);
  const current = pipelines.find((p) => p.id === currentId);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="flex h-11 w-full items-center gap-2 rounded-lg border bg-background px-3 text-left text-[14.5px] font-semibold"
      >
        <span className="min-w-0 flex-1 truncate">
          {current?.name ?? "Pipeline"}
        </span>
        {pipelines.length > 1 && (
          <span className="text-[12.5px] font-medium text-muted-foreground">
            {pipelines.length} pipelines
          </span>
        )}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="bg-background">
          <DrawerHeader>
            <DrawerTitle>Pipelines</DrawerTitle>
            <DrawerDescription className="sr-only">
              Pick the pipeline the board shows.
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-6">
            <div className="overflow-hidden rounded-[10px] border">
              {pipelines.map((p) => {
                const picked = p.id === currentId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => {
                      setOpen(false);
                      onPick(p.id);
                    }}
                    className={cn(
                      "flex min-h-[60px] w-full items-center gap-2.5 border-b px-3.5 py-2.5 text-left last:border-b-0 active:bg-muted",
                      picked && "bg-primary/10",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold">
                        {p.name}
                      </span>
                      <span className="block text-[12.5px] text-muted-foreground">
                        {deals(p.liveDealCount)} ·{" "}
                        {wholeFromMinor(p.liveTotalMinor, currency)}
                      </span>
                    </span>
                    {picked && <Check className="size-4 text-primary" />}
                  </button>
                );
              })}
            </div>
            {canManage && (
              <Link
                href="/sales/pipeline/new"
                className="mt-2.5 flex h-12 items-center justify-center gap-2 rounded-[10px] border text-sm font-semibold active:bg-muted"
              >
                <Plus className="size-4 text-muted-foreground" />
                New pipeline
              </Link>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
