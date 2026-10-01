import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/shared/ui/tooltip";
import { Info } from "lucide-react";

const InfoTooltip = ({ content }: { content: string }) => (
  <TooltipProvider>
    <Tooltip>
      {/* An outline icon in a light grey: the filled dark circle it
          replaced pulled the eye away from the title it sits beside. */}
      <TooltipTrigger
        aria-label="More info"
        className="ml-1 inline-flex cursor-pointer rounded-full text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Info className="size-4" />
      </TooltipTrigger>
      {/* Larger text and more padding than the base tooltip's text-xs /
          py-1.5: that sizing suits the terse labels tooltips usually
          carry, but an info tip is a sentence or two of explanation and
          reads as cramped fine print at those values. */}
      <TooltipContent className="w-96 px-3.5 py-3 text-sm leading-relaxed">
        <p>{content}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export default InfoTooltip;
