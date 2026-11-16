import type { AxiosInstance } from "axios";
import type { IconType } from "react-icons";

/**
 * What a tour walks through, found when it starts: record ids, and the
 * customers' first names its captions use. Null when nothing was found,
 * which skips the steps that need it.
 */
export type TourRecords = Record<string, string | null>;

/**
 * Something "Play it for me" does on a step once the ring shows. There is
 * deliberately no save (docs/demo/tours.md): Ìtura is one store for every
 * visitor, so a tour opens and fills a dialog, rings its button and closes
 * it, and shows the result on a record already in that state.
 */
export type TourAction =
  /** Clicks the element, e.g. a button that opens a dialog or a tab. */
  | { kind: "click"; target: string }
  /** Moves the ring to another element. */
  | { kind: "ring"; target: string }
  | { kind: "pause"; ms: number };

export type TourStep = {
  /** The page it's on; null when its record wasn't found, which skips it. */
  route: (records: TourRecords) => string | null;
  /** CSS selector the ring goes round on arrival. */
  target: string;
  /** Caption heading and text; `{name}` placeholders come from the records. */
  title: string;
  body: string;
  actions?: TourAction[];
  /** The step opens a dialog, closed (never submitted) when it ends. */
  closeDialog?: boolean;
};

export type TourDefinition = {
  id: string;
  title: string;
  /** One line for the start card and the Tours menu. */
  summary: string;
  length: string;
  find: (api: AxiosInstance, storeId: string) => Promise<TourRecords>;
  steps: TourStep[];
  result: {
    title: string;
    body: string;
    /** A mark for the story, e.g. WhatsApp's, white on its colour. */
    icon?: { Icon: IconType; color: string };
  };
};

/** Fills `{name}` placeholders from the records. */
export function fillCaption(text: string, records: TourRecords): string {
  return text.replace(/\{(\w+)\}/g, (_, key) => records[key] ?? "the customer");
}
