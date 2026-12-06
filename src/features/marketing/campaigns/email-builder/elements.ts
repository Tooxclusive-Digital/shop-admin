import {
  Image as ImageIcon,
  GalleryHorizontal,
  Type,
  RectangleHorizontal,
  ShoppingBag,
  LayoutGrid,
  PanelLeft,
  PlayCircle,
  Minus,
  MoveVertical,
  Share2,
  type LucideIcon,
} from "lucide-react";
import type { BlockType } from "./content";

export type ElementInfo = {
  type: BlockType;
  label: string;
  hint: string;
  icon: LucideIcon;
};

/** What the Add tab offers, in its order. */
export const ELEMENTS: ElementInfo[] = [
  {
    type: "text",
    label: "Text",
    hint: "Headings, words and links",
    icon: Type,
  },
  {
    type: "image",
    label: "Image",
    hint: "One picture with a link",
    icon: ImageIcon,
  },
  {
    type: "button",
    label: "Button",
    hint: "A link people tap",
    icon: RectangleHorizontal,
  },
  {
    type: "product",
    label: "Product",
    hint: "Photo, name, price and button",
    icon: ShoppingBag,
  },
  {
    type: "products",
    label: "Product grid",
    hint: "Two to six products",
    icon: LayoutGrid,
  },
  {
    type: "imageText",
    label: "Image + text",
    hint: "A picture beside words",
    icon: PanelLeft,
  },
  {
    type: "images",
    label: "Image row",
    hint: "Two or three pictures",
    icon: GalleryHorizontal,
  },
  {
    type: "video",
    label: "Video",
    hint: "A still that opens the video",
    icon: PlayCircle,
  },
  {
    type: "divider",
    label: "Divider",
    hint: "A line between parts",
    icon: Minus,
  },
  { type: "spacer", label: "Spacer", hint: "Empty space", icon: MoveVertical },
  {
    type: "social",
    label: "Social links",
    hint: "Your social icons",
    icon: Share2,
  },
];

export const ELEMENT_BY_TYPE = Object.fromEntries(
  ELEMENTS.map((e) => [e.type, e]),
) as Record<BlockType, ElementInfo>;
