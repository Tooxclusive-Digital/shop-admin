"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { personTone } from "@/shared/utils/person-tone";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useAuthPermissions } from "@/lib/auth/use-permissions";
import { hasPermission } from "@/lib/auth/has-permission";
import { useAssignableUsers, useDealPeople } from "../hooks/use-pipeline";
import type { DealDetail } from "../types/pipeline.type";
import { daysSince } from "../utils/follow-up-dates";
import { initials } from "./deal-card";
import { SectionHeading } from "./deal-details";

/**
 * Who's on the deal: the owner, then everyone added, who see it and work
 * on it as the owner does. The owner or a manager adds and removes
 * people; anyone added can leave.
 */
export function DealPeople({ detail }: { detail: DealDetail }) {
  const router = useRouter();
  const { data: session } = useSession();
  const me = session?.user?.id ?? null;
  const { permissions } = useAuthPermissions();
  const seesEverything = hasPermission(permissions, ["deals.read_all"]);
  const { deal, collaborators } = detail;
  const canManage = detail.can.managePeople;
  const people = useDealPeople(deal.id);
  const assignable = useAssignableUsers(canManage ? deal.storeId : null);
  const [leaving, setLeaving] = useState(false);

  const onDeal = new Set([
    ...(deal.owner ? [deal.owner.id] : []),
    ...collaborators.map((c) => c.id),
  ]);
  const addable = (assignable.data ?? []).filter((u) => !onDeal.has(u.id));

  const add = (user: { id: string; name: string }) =>
    people.add.mutate(user.id, {
      onSuccess: () => toast.success(`${user.name} added to the deal.`),
    });

  const takeOff = (user: { id: string; name: string }) =>
    people.remove.mutate(user.id, {
      onSuccess: () => toast.success(`${user.name} taken off the deal.`),
    });

  const leave = () =>
    people.remove.mutate(me!, {
      onSuccess: () => {
        setLeaving(false);
        toast.success("You've left the deal.");
        // Without deals.read_all, the deal is gone from view now.
        if (!seesEverything) router.push("/sales/pipeline");
      },
    });

  return (
    <section aria-labelledby="deal-people">
      <SectionHeading
        id="deal-people"
        action={
          canManage ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Add
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                  Add someone to this deal
                </DropdownMenuLabel>
                {addable.map((u) => (
                  <DropdownMenuItem key={u.id} onSelect={() => add(u)}>
                    <Avatar name={u.name} />
                    <span className="truncate">{u.name}</span>
                  </DropdownMenuItem>
                ))}
                {!addable.length && (
                  <DropdownMenuItem disabled>
                    {assignable.isLoading
                      ? "Loading…"
                      : "Everyone who works on deals here is on it"}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null
        }
      >
        People
      </SectionHeading>

      <ul>
        <PersonRow
          name={deal.owner?.name ?? "Nobody yet"}
          muted={!deal.owner}
          isYou={!!deal.owner && deal.owner.id === me}
          note="Owner"
        />
        {collaborators.map((c) => {
          const days = daysSince(c.addedAt);
          return (
            <PersonRow
              key={c.id}
              name={c.name}
              isYou={c.id === me}
              note={
                days === 0
                  ? "Added today"
                  : `Added ${days} ${days === 1 ? "day" : "days"} ago`
              }
              action={
                c.id === me ? (
                  <button
                    type="button"
                    onClick={() =>
                      seesEverything ? leave() : setLeaving(true)
                    }
                    className="text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Leave
                  </button>
                ) : canManage ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={`Take ${c.name} off the deal`}
                        onClick={() => takeOff(c)}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Take off the deal</TooltipContent>
                  </Tooltip>
                ) : null
              }
            />
          );
        })}
      </ul>
      {!collaborators.length && canManage && (
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Add someone to share the deal and hand them follow-ups.
        </p>
      )}

      <Dialog open={leaving} onOpenChange={setLeaving}>
        <DialogContent className="max-w-[420px] bg-background">
          <DialogHeader>
            <DialogTitle>Leave this deal?</DialogTitle>
            <DialogDescription>
              You&apos;ll stop seeing it, and any follow-ups you have on it go
              to the owner. Someone can add you back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="clean" onClick={() => setLeaving(false)}>
              Stay on it
            </Button>
            <Button
              variant="destructive"
              onClick={leave}
              isLoading={people.remove.isPending}
            >
              Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function PersonRow({
  name,
  note,
  isYou,
  muted,
  action,
}: {
  name: string;
  note: string;
  isYou?: boolean;
  muted?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <li className="flex min-h-[46px] items-center gap-2.5 border-b py-1.5 last:border-b-0">
      <Avatar name={name} />
      <span className="min-w-0 flex-1">
        <span
          className={
            muted
              ? "block truncate text-sm text-muted-foreground"
              : "block truncate text-sm"
          }
        >
          {name}
          {isYou && <span className="text-muted-foreground"> (you)</span>}
        </span>
        <span className="block text-[12.5px] text-muted-foreground">
          {note}
        </span>
      </span>
      {action}
    </li>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-[26px] shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold",
        personTone(name),
      )}
    >
      {initials(name)}
    </span>
  );
}
