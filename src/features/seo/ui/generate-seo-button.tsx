"use client";

import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";

export function GenerateSeoButton({
  onGenerate,
  isGenerating,
  disabled,
}: {
  onGenerate: () => void;
  isGenerating?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onGenerate}
      disabled={disabled || isGenerating}
    >
      {isGenerating ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="mr-2 h-4 w-4" />
      )}
      {isGenerating ? "Generating…" : "Generate with AI"}
    </Button>
  );
}
