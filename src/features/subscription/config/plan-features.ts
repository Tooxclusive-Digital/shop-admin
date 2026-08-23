// features/subscriptions/config/plan-features.ts
// Source of truth for the comparison table — UI only.
//
// Post-repricing model: almost every feature ships to every self-serve
// tier now (Starter/Growth/Pro) — the real differentiators are QUOTAS
// (stores, staff, credits, data retention) and a small handful of
// genuinely Enterprise-only integration items (custom domain, Zoho, API
// access, webhooks — things that need setup support, not just a bigger
// number). Enterprise itself is not a self-serve column: it's negotiated,
// so it's intentionally absent from this table — a merchant comparing
// self-serve tiers has nothing to compare it against here.

export const PLAN_COMPARISON = {
  categories: [
    {
      label: "Stores & Team",
      features: [
        {
          key: "maxStores",
          label: "Stores",
          Starter: "1",
          Growth: "2",
          Pro: "5",
        },
        {
          key: "maxTeamMembers",
          label: "Team members",
          Starter: "5",
          Growth: "10",
          Pro: "25",
        },
        {
          key: "multiLocation",
          label: "Multi-location",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Orders & Inventory",
      features: [
        {
          key: "orders",
          label: "Orders management",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "inventory",
          label: "Inventory tracking",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "bulkActions",
          label: "Bulk actions",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "quotes",
          label: "Quote requests",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "customOrders",
          label: "Custom orders",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Customers",
      features: [
        {
          key: "customers",
          label: "Customer management",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "customerGroups",
          label: "Customer groups",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Payments & Billing",
      features: [
        {
          key: "paystackGateway",
          label: "Paystack gateway",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "bankTransfer",
          label: "Bank transfer",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "invoicing",
          label: "Invoicing",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "taxSettings",
          label: "Tax settings",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Shipping",
      features: [
        {
          key: "shippingZones",
          label: "Shipping zones",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "shippingIntegrations",
          label: "Fez & Shipbubble",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Marketing & Campaigns",
      features: [
        {
          key: "emailCampaigns",
          label: "Email campaigns",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "sms",
          label: "SMS campaigns",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "monthlyCredits",
          label: "Monthly credits",
          Starter: "200",
          Growth: "800",
          Pro: "2,000",
        },
        {
          key: "subscriberManagement",
          label: "Subscriber management",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Analytics & Reports",
      features: [
        {
          key: "analytics",
          label: "Analytics dashboard",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "analyticsRetention",
          label: "Data retention",
          Starter: "30 days",
          Growth: "90 days",
          Pro: "365 days",
        },
        {
          key: "revenueReports",
          label: "Revenue reports",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "staffActivityLogs",
          label: "Staff activity logs",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Storefront",
      features: [
        {
          key: "storefront",
          label: "Online storefront",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "customDomain",
          label: "Custom domain",
          Starter: false,
          Growth: false,
          Pro: false,
        },
        {
          key: "blogModule",
          label: "Blog",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "productReviews",
          label: "Product reviews",
          Starter: true,
          Growth: true,
          Pro: true,
        },
      ],
    },
    {
      label: "Integrations",
      features: [
        {
          key: "googleAnalytics",
          label: "Google Analytics",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "facebookPixel",
          label: "Facebook Pixel",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "zohoIntegration",
          label: "Zoho CRM",
          Starter: false,
          Growth: false,
          Pro: false,
        },
        {
          key: "apiAccess",
          label: "API access",
          Starter: false,
          Growth: false,
          Pro: false,
        },
        {
          key: "webhooks",
          label: "Webhooks",
          Starter: false,
          Growth: false,
          Pro: false,
        },
      ],
    },
    {
      label: "Support",
      features: [
        {
          key: "emailSupport",
          label: "Email support",
          Starter: true,
          Growth: true,
          Pro: true,
        },
        {
          key: "prioritySupport",
          label: "Priority support",
          Starter: false,
          Growth: false,
          Pro: true,
        },
      ],
    },
  ],
} as const;

export const PLAN_NAMES = ["Starter", "Growth", "Pro"] as const;
export type PlanName = (typeof PLAN_NAMES)[number];
