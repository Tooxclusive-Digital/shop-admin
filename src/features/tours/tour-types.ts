import type { AxiosInstance } from "axios";
import type { IconType } from "react-icons";

/**
 * What a tour walks through, found when it starts: record ids, and the
 * names and numbers its captions and targets use. Null when nothing was
 * found, which skips the steps that need it.
 */
export type TourRecords = Record<string, string | null>;

/**
 * An element on the page: a CSS selector, or the first match whose text
 * has all of `text` (falling back to one with just the first of them).
 * `{key}` placeholders in the text come from the records.
 */
export type TourTarget = string | { selector: string; text: string | string[] };

/** A target, or an element a `run` action has already picked out. */
export type TourRef = TourTarget | HTMLElement;

/** What a `run` action and a tour's tidy-up can do on the page. */
export type TourHelpers = {
  records: TourRecords;
  /** Waits for the element, up to `timeoutMs`; null if it never shows. */
  find: (target: TourRef, timeoutMs?: number) => Promise<HTMLElement | null>;
  /** Whether it's on the page now, without waiting. */
  has: (target: TourRef) => boolean;
  click: (target: TourRef) => Promise<boolean>;
  /** Types into an input as a person would, a letter at a time; "" clears it. */
  type: (target: TourRef, text: string) => Promise<boolean>;
  /** Moves the ring to it. */
  ring: (target: TourRef) => Promise<boolean>;
  pause: (ms: number) => Promise<void>;
  cancelled: () => boolean;
};

/**
 * Something "Play it for me" does on a step once the ring shows. There is
 * deliberately no save: tours run on the merchant's own store, so a tour
 * opens a form or dialog, rings its button and closes it, and shows the
 * result on a record already in that state. Never type into anything that
 * saves by itself.
 */
export type TourAction =
  /** Clicks the element, e.g. a button that opens a dialog or a tab. */
  | { kind: "click"; target: TourTarget }
  /** Moves the ring to another element. */
  | { kind: "ring"; target: TourTarget }
  /** Types into an input, a letter at a time. */
  | { kind: "type"; target: TourTarget; text: string }
  | { kind: "pause"; ms: number }
  /** Anything else, e.g. "add these to the till, unless they're there". */
  | { kind: "run"; run: (h: TourHelpers) => Promise<void> };

export type TourStep = {
  /** The page it's on; null when its record wasn't found, which skips it. */
  route: (records: TourRecords) => string | null;
  /**
   * A sidebar or settings link this step needs open to this person; the
   * step is skipped when their plan, role or plugins hide it.
   */
  needs?: string;
  /** What the ring goes round on arrival. */
  target: TourTarget;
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
  /** One line for the start card and the tours dialog. */
  summary: string;
  length: string;
  /**
   * Sidebar or settings links the whole tour needs open to this person.
   * The tours dialog lists it only when every one is.
   */
  needs: string[];
  find: (api: AxiosInstance, storeId: string) => Promise<TourRecords>;
  steps: TourStep[];
  /**
   * Puts back what the tour changed in this browser (the till's cart,
   * sales view) when it ends, however it ends.
   */
  tidy?: (h: TourHelpers) => Promise<void>;
  result: {
    title: string;
    body: string;
    /** A mark for the story, e.g. WhatsApp's, white on its colour. */
    icon?: { Icon: IconType; color: string };
    /** The tour the result offers next. */
    next?: string;
  };
};

/** Fills `{name}` placeholders from the records. */
export function fillCaption(text: string, records: TourRecords): string {
  return text.replace(/\{(\w+)\}/g, (_, key) => records[key] ?? "the customer");
}

/**
 * A target's text with its placeholders filled; a text whose record is
 * missing is left out rather than matched as "the customer".
 */
export function targetTexts(target: TourTarget, records: TourRecords) {
  if (typeof target === "string") return [];
  const texts = Array.isArray(target.text) ? target.text : [target.text];
  return texts.flatMap((t) => {
    let missing = false;
    const filled = t.replace(/\{(\w+)\}/g, (_, key) => {
      const value = records[key];
      if (!value) missing = true;
      return value ?? "";
    });
    return missing || !filled.trim() ? [] : [filled];
  });
}
