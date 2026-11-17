"use client";

import { useSession } from "next-auth/react";
import { Button } from "@/shared/ui/button";
import { AssistantMark } from "@/features/assistant/ui/assistant-mark";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useGetMySubscription } from "@/features/subscription/hooks/use-subscriptions";
import {
  planHasFeature,
  describeRequiredPlan,
  FEATURE_MIN_PLAN,
  type PlanName,
} from "@/features/subscription/config/plan-features.map";

export function GenerateProductContentButton({
  onGenerate,
  isGenerating,
  disabled,
}: {
  onGenerate: () => void;
  isGenerating?: boolean;
  disabled?: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data: subscription } = useGetMySubscription(session, axios);

  const planName =
    subscription?.status === "trialing"
      ? "Pro"
      : (subscription?.plan.name ?? "Free");

  // Reuses the seoGeneration plan gate — same "AI content tools" tier.
  const eligible = planHasFeature(planName, "seoGeneration");

  const button = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onGenerate}
      disabled={disabled || isGenerating || !eligible}
    >
      {/* The AI Assistant's mark, as everywhere the AI writes: still,
          then thinking (the orb circles) while it writes. */}
      <AssistantMark size={16} thinking={isGenerating} className="mr-2" />
      {isGenerating ? "Generating…" : "Generate with AI"}
    </Button>
  );

  if (eligible) return button;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-block">{button}</span>
      </TooltipTrigger>
      <TooltipContent>
        Requires the{" "}
        {describeRequiredPlan(FEATURE_MIN_PLAN.seoGeneration as PlanName)}
      </TooltipContent>
    </Tooltip>
  );
}
