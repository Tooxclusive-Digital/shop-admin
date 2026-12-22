import { MdBarChart } from "react-icons/md";
import { FaFacebook } from "react-icons/fa";
import { IntegrationCardConfig } from "../types/analytics.types";

export const INTEGRATIONS: readonly IntegrationCardConfig[] = [
  {
    provider: "ga4",
    title: "Google Analytics",
    description:
      "See who visits your website, what they look at and what they buy, in your own Google Analytics.",
    icon: <MdBarChart />,
    brandColor: "#F9AB00",
    docsLabel: "Needs: Measurement ID (G-XXXXXXXXXX)",
    fields: [
      {
        key: "measurementId",
        label: "Measurement ID",
        placeholder: "G-XXXXXXXXXX",
        required: true,
        type: "text",
        help: "In Google Analytics, go to Admin → Data streams → Web.",
        patternHint: "It starts with G-.",
      },
      {
        key: "requiresConsent",
        label: "Require cookie consent",
        type: "switch",
        help: "If enabled, your storefront should only load GA4 after consent.",
      },
    ],
    toPublicConfig: (v) => ({
      measurementId: String(v.measurementId ?? "").trim(),
    }),
    fromPublicConfig: (c) => ({
      measurementId: c?.measurementId ?? "",
    }),
  },

  {
    provider: "meta_pixel",
    title: "Facebook Pixel",
    description:
      "See which Facebook and Instagram ads bring sales, and show ads to people who visited.",
    brandColor: "#1877F2",
    icon: <FaFacebook />,
    docsLabel: "Needs: Pixel ID (numbers)",
    fields: [
      {
        key: "pixelId",
        label: "Pixel ID",
        placeholder: "123456789012345",
        required: true,
        type: "text",
        help: "In Meta Events Manager, go to Data sources.",
        patternHint: "It's numbers only.",
      },
      {
        key: "requiresConsent",
        label: "Require cookie consent",
        type: "switch",
        help: "If enabled, your storefront should only load Pixel after consent.",
      },
    ],
    toPublicConfig: (v) => ({
      pixelId: String(v.pixelId ?? "").trim(),
    }),
    fromPublicConfig: (c) => ({
      pixelId: c?.pixelId ?? "",
    }),
  },
] as const;
