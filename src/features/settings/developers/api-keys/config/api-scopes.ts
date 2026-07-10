// Must stay in sync with the backend scope catalog:
// backend/src/domains/iam/api-keys/api-scopes.ts
export const API_SCOPES = [
  {
    scope: "products:read",
    label: "Read products",
    description: "List, search, and view product details and categories",
    defaultChecked: true,
  },
  {
    scope: "inventory:read",
    label: "Read inventory",
    description: "Stock levels and availability per location",
    defaultChecked: true,
  },
  {
    scope: "orders:read",
    label: "Read orders",
    description: "Look up orders, payment status, and delivery status",
    defaultChecked: true,
  },
  {
    scope: "customers:read",
    label: "Read customers",
    description: "Search customers by name, email, or phone",
    defaultChecked: false,
  },
  {
    scope: "customers:write",
    label: "Create/update customers",
    description: "Register new customers from the integration",
    defaultChecked: false,
  },
] as const;

export type ApiScope = (typeof API_SCOPES)[number]["scope"];
