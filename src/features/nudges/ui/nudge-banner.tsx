// features/nudges/ui/nudge-banner.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useDismissNudge, useGetNudges } from "../hooks/use-nudges";
import { NudgeCard } from "./nudge-card";

export function NudgeBanner() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const [expanded, setExpanded] = useState(false);

  const { data: nudges = [] } = useGetNudges(session, axios, activeStoreId);
  const dismiss = useDismissNudge(session, axios);

  if (!nudges.length) return null;

  const hasCritical = nudges.some((n) => n.severity === "critical");

  return (
    <div className="mb-3 -mt-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
          "animate-in slide-in-from-right-8 fade-in duration-500",
          hasCritical
            ? "bg-red-500/10 text-red-600 hover:bg-red-500/15"
            : "bg-amber-500/10 text-amber-600 hover:bg-amber-500/15",
        )}
      >
        <Image
          src="/zuri/Zuri-see.svg"
          alt=""
          width={32}
          height={32}
          className="shrink-0 object-contain"
        />
        <span className="truncate">
          {nudges.length} thing{nudges.length === 1 ? "" : "s"} need
          {nudges.length === 1 ? "s" : ""} your attention
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 ml-auto shrink-0 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      {expanded && (
        <div className="flex flex-col gap-2 mt-2">
          {nudges.map((nudge, i) => (
            <NudgeCard
              key={nudge.id}
              nudge={nudge}
              onDismiss={(id) => dismiss.mutate(id)}
              delayMs={i * 60}
            />
          ))}
        </div>
      )}
    </div>
  );
}
