/* eslint-disable @typescript-eslint/no-explicit-any */
export type PaymentMethod =
  | "gateway"
  | "bank_transfer"
  | "cash"
  | "pos"
  | "manual"
  | "whatsapp";
export type GatewayProvider = "paystack" | "stripe"; // extend later

export type StorePaymentMethodStatus =
  | "disconnected"
  | "pending"
  | "connected"
  | "error"
  | "configured"
  | "unconfigured";

export type BankDetails = {
  accountName: string;
  accountNumber: string;
  bankName: string;
  // Optional — UK/Ireland-style banks use this alongside the account
  // number; Nigerian and most other banks don't need it.
  sortCode?: string | null;
  instructions?: string | null;
};

export type GatewayConfigPaystack = {
  publicKey: string;
  secretKey?: string; // server stores; admin can set; storefront never sees
  channels?: string[]; // optional
};

export type GatewayConfigStripe = {
  publishableKey: string;
  secretKey?: string;
  connectedAccountId?: string | null;
};

export type StorePaymentMethodRow = {
  id: string;
  companyId: string;
  storeId: string;

  method: PaymentMethod;
  provider?: GatewayProvider | null;

  isEnabled: boolean;
  status: StorePaymentMethodStatus;
  lastError?: string | null;

  // admin endpoint may return full config
  config?: any;

  createdAt: string;
  updatedAt: string;
};

export type PaymentCategory = "online" | "manual" | "international";

export type PaymentIntegrationCard = {
  key: string; // e.g. "gateway:paystack" | "bank_transfer" | "cash"
  category: PaymentCategory; // ✅ for tabs/grouping
  method: "gateway" | "bank_transfer" | "cash" | "pos" | "manual" | "whatsapp";
  provider?: string | null; // for gateways

  title: string;
  description: string;

  icon: React.ReactNode;

  // optional image (brand logo)
  imageUrl?: string; // ✅ show logo in card header
  imageAlt?: string;

  fields?: Array<{
    key: string;
    label: string;
    placeholder?: string;
    required?: boolean;
    type: "text" | "textarea" | "phone" | "select";
    secret?: boolean;
    help?: string;
    /** Choices for a `select` field. Values are strings; toConfig converts. */
    options?: Array<{ value: string; label: string }>;
  }>;

  /** Subtitle of the settings dialog. Defaults to a generic credentials line,
   * which reads wrong on a method whose settings aren't credentials. */
  settingsDescription?: string;

  fromConfig: (row: any) => Record<string, any>;
  toConfig: (values: Record<string, any>) => Record<string, any>;

  /** Renders one of two forms depending on the merchant's plan — Enterprise
   * supplies their own gateway keys, everyone else settles through ours.
   * The card resolves which at runtime from the server. */
  planDependent?: boolean;

  /** Onboards via Stripe Connect rather than a credentials form: the
   * merchant authorises us inside Stripe and never handles API keys. Such
   * a card has no `fields` — it renders a connect/disconnect flow instead
   * of the toggle-plus-settings form every other method uses. */
  connectFlow?: boolean;

  /** Taken by SalesCenta on its own Stripe account, not the merchant's: a
   * shopper paying in another currency than the store's. Nothing to set up
   * here — it's on when the store offers other currencies (Store settings),
   * so the card shows that instead of a toggle. */
  international?: boolean;

  // only enable toggling on when a saved (not just typed) value passes this
  requiresValidSavedConfig?: (row: any) => boolean;

  // custom action shown next to Save in the settings dialog (e.g. "Test number")
  testAction?: (row: any) => { label: string; href: string } | null;

  enableWarning?: {
    title?: string;
    description?: string;
    confirmText?: string; // e.g. "Continue"
  };

  /**
   * Provider is on the roadmap but has no working backend integration —
   * shown as "Coming soon" and not connectable. Without this a merchant
   * can save real API keys for a gateway that silently fails at
   * checkout, which is worse than not listing it at all.
   */
  comingSoon?: boolean;
};

// Gateway providers you support (extend safely)
export type PaymentGatewayProvider = "paystack" | "stripe" | "fincra";

// Manual methods (maps 1:1 to paymentMethodEnum)
export type ManualPaymentMethod = "bank_transfer" | "cash" | "pos";

// ----
// The IMPORTANT one you asked for 👇
// ----
export type PaymentMethodKey =
  | `gateway:${PaymentGatewayProvider}`
  | ManualPaymentMethod;
