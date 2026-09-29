import React from "react";
import { FaUniversity } from "react-icons/fa";
import { FaMoneyBillWave } from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa6";
import { isValidPhoneNumber } from "libphonenumber-js";
import { PaymentIntegrationCard } from "../types/payment-methods.type";

export const PAYMENT_METHODS: PaymentIntegrationCard[] = [
  // --------------------
  // ONLINE (Gateway)
  // --------------------
  {
    key: "gateway:paystack",
    category: "online",
    method: "gateway",
    provider: "paystack",
    title: "Paystack",
    description:
      "Accept card & bank payments via Paystack.",
    // Which form this card shows is decided at runtime, not here: Enterprise
    // merchants keep their own Paystack keys (the fields below), everyone
    // else gives us a settlement account and transacts through ours. The
    // card asks the server which model applies — see
    // paystack-subaccount-card.tsx.
    planDependent: true,
    icon: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/images.png",
    fields: [
      {
        key: "publicKey",
        label: "Public Key",
        placeholder: "pk_test_...",
        required: true,
        type: "text",
      },
      {
        key: "secretKey",
        label: "Secret Key",
        placeholder: "sk_test_...",
        required: true,
        type: "text",
        secret: true,
      },
    ],
    fromConfig: (row) => ({
      publicKey: row?.config?.publicKey ?? "",
      secretKey: row?.config?.secretKey ?? "",
    }),
    toConfig: (values) => ({
      publicKey: String(values.publicKey ?? "").trim(),
      secretKey: String(values.secretKey ?? "").trim(),
    }),
    enableWarning: {
      title: "Paystack setup required",
      description:
        "You’ll need your Paystack public and secret keys before enabling this payment method.",
      confirmText: "Configure Paystack",
    },
  },

  {
    key: "gateway:stripe",
    category: "online",
    method: "gateway",
    provider: "stripe",
    title: "Stripe",
    description:
      "Accept card payments worldwide. Connect your Stripe account in a couple of clicks — no API keys to copy.",
    icon: "https://centa-hr.s3.amazonaws.com/019b40f4-a8f1-7b26-84d0-45069767fa8c/0x0.png",
    // Connect replaces the old publishable/secret/webhook key form: the
    // merchant authorises us inside Stripe's own hosted onboarding, and we
    // store an account id instead of their credentials.
    connectFlow: true,
    fields: [],
    fromConfig: () => ({}),
    toConfig: () => ({}),
  },

  // --------------------
  // MANUAL
  // --------------------
  {
    key: "bank_transfer",
    category: "manual",
    method: "bank_transfer",
    title: "Bank Transfer",
    description:
      "Let customers pay by bank transfer and upload evidence. The account they see is managed under Settings → Bank accounts.",
    icon: <FaUniversity size={30} color="green" />,
    // No bank details here: the account shown at checkout comes from
    // bank_accounts, not from a copy stored here. Two places to edit the
    // same numbers is exactly what let them drift — a merchant could update
    // one and leave customers being told to pay into the other.
    //
    // The one setting is how long an unpaid order keeps its stock. The
    // backend defaults to 48 hours when none is saved, and 0 means no
    // deadline — the stock stays held until the order is cancelled.
    settingsDescription:
      "Choose how long an unpaid order keeps its items set aside.",
    fields: [
      {
        key: "holdHours",
        label: "Keep items for",
        type: "select",
        options: [
          { value: "24", label: "24 hours" },
          { value: "48", label: "48 hours (recommended)" },
          { value: "72", label: "72 hours" },
          { value: "0", label: "Until I cancel the order" },
        ],
        help: "Nobody else can buy these items while the customer pays. If they haven't paid by then, the order is cancelled and the items go back on sale. If they pay later, the order comes back.",
      },
    ],
    fromConfig: (row) => ({
      holdHours: String(row?.config?.holdHours ?? 48),
    }),
    toConfig: (values) => ({
      holdHours: Number(values.holdHours ?? 48),
    }),
    enableWarning: {
      title: "Bank Transfer requires manual confirmation",
      description:
        "Customers will upload a transfer receipt, and you’ll need to manually verify and mark payments as completed in your dashboard.",
      confirmText: "I understand",
    },
  },

  {
    key: "cash",
    category: "manual",
    method: "cash",
    title: "Cash",
    description: "Accept cash payments (in-person / delivery).",
    icon: <FaMoneyBillWave size={30} color="green" />,
    fields: [],
    fromConfig: () => ({}),
    toConfig: () => ({}),
  },

  // Manual, not online: no money moves through a gateway — the merchant
  // confirms payment themselves. Storefront checkout files it under
  // Manual too, and the two used to disagree.
  {
    key: "whatsapp",
    category: "manual",
    method: "whatsapp",
    title: "WhatsApp",
    description: "Let customers check out via WhatsApp — you confirm payment manually.",
    icon: <FaWhatsapp size={30} color="#25d366" />,
    fields: [
      {
        key: "phoneNumber",
        label: "WhatsApp number",
        placeholder: "+2348012345678",
        required: true,
        type: "phone",
        help: "Include country code, e.g. +234...",
      },
    ],
    fromConfig: (row) => ({
      phoneNumber: row?.config?.phoneNumber ?? "",
    }),
    toConfig: (values) => ({
      phoneNumber: String(values.phoneNumber ?? "").trim(),
    }),
    requiresValidSavedConfig: (row) =>
      isValidPhoneNumber(row?.config?.phoneNumber ?? ""),
    testAction: (row) => {
      const phone = row?.config?.phoneNumber ?? "";
      if (!isValidPhoneNumber(phone)) return null;
      return {
        label: "Test number",
        href: `https://wa.me/${phone.replace(/[^0-9]/g, "")}`,
      };
    },
    enableWarning: {
      title: "WhatsApp number required",
      description:
        "Save a valid WhatsApp number (with country code) before enabling this payment method.",
      confirmText: "Configure WhatsApp",
    },
  },
];
