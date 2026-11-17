import { FaChartLine } from "react-icons/fa";
import type { TourDefinition } from "./tour-types";

const chip = (label: string) => ({
  selector: '[role="group"] button[aria-pressed]',
  text: label,
});
const panel = (title: string) => ({ selector: "section", text: title });
const ASK_ASSISTANT = '[data-tour="ask-assistant"]';

/**
 * Tour 5: where the money came from this month, ending with a question
 * for the AI Assistant. It asks nothing: the question is typed and Send ringed, never
 * pressed, since an answer costs a call to the model and AI credits. The
 * typed question is cleared when the tour ends.
 */
export const numbersTour: TourDefinition = {
  id: "numbers",
  title: "Know your numbers",
  summary: "Where the money came from this month, and what to do next.",
  length: "60 s",
  needs: ["/analytics"],

  async find() {
    return {};
  },

  steps: [
    {
      route: () => "/dashboard",
      target: '[data-tour="overview-summary"]',
      title: "Your month at a glance.",
      body: "Every figure compares itself with the period before.",
    },
    {
      route: () => "/analytics",
      target: chip("Sales"),
      title: "See where sales come from.",
      body: "WhatsApp, Instagram, the website and the till, side by side.",
      actions: [
        { kind: "click", target: chip("Sales") },
        { kind: "ring", target: panel("Sales by channel") },
      ],
    },
    {
      route: () => "/analytics",
      target: chip("Website"),
      title: "Where shoppers drop off.",
      body: "From visit to cart to paid, so you know what to fix.",
      actions: [
        { kind: "pause", ms: 900 },
        { kind: "click", target: chip("Website") },
        { kind: "ring", target: panel("Conversion funnel") },
      ],
    },
    {
      route: () => "/analytics",
      target: panel("Traffic sources"),
      title: "Which posts and ads bring buyers.",
      body: "Instagram, WhatsApp, search or a link you shared: see what sends people.",
    },
    {
      route: () => "/marketing/discounts",
      needs: "/marketing/discounts",
      target: "tbody tr",
      title: "Did the promo pay off?",
      body: "Every code counts the orders that used it, so you can see which ones work.",
    },
    {
      route: () => "/sales/expenses",
      needs: "/sales/expenses",
      target: { selector: '[role="tab"]', text: "Reports" },
      title: "Profit, not just sales.",
      body: "Record what you spend, and Profit & Loss shows what you actually made.",
      actions: [
        { kind: "pause", ms: 900 },
        {
          kind: "click",
          target: { selector: '[role="tab"]', text: "Reports" },
        },
        { kind: "pause", ms: 500 },
        { kind: "ring", target: { selector: "a", text: "Profit & Loss" } },
      ],
    },
    {
      route: () => "/dashboard",
      target: ASK_ASSISTANT,
      title: "Or just ask.",
      body: "Your AI Assistant answers from your store's own numbers. Press the arrow to try it.",
      actions: [
        { kind: "pause", ms: 800 },
        {
          kind: "type",
          target: `${ASK_ASSISTANT} input`,
          text: "What sold best this week?",
        },
        { kind: "pause", ms: 500 },
        { kind: "ring", target: `${ASK_ASSISTANT} button[type="submit"]` },
      ],
    },
  ],

  async tidy(h) {
    if (h.has(`${ASK_ASSISTANT} input`))
      await h.type(`${ASK_ASSISTANT} input`, "");
  },

  result: {
    title: "Now you know what's working.",
    body: "Sales, best sellers and profit, without a spreadsheet.",
    icon: { Icon: FaChartLine, color: "#ea580c" },
    next: "whatsapp",
  },
};
