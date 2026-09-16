import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/shared/ui/tooltip";
import { FaCircleInfo } from "react-icons/fa6";

const InfoTooltip = ({ content }: { content: string }) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger>
        <span className="text-textSecondary">
          <FaCircleInfo className="ml-1 h-4 w-4 text-muted-foreground inline cursor-pointer" />
        </span>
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
