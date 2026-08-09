// Any ISO 4217 code works end-to-end (stores.defaultCurrency is a free-text
// column, and Intl.NumberFormat formats any valid code) — this list is just
// what's offered in the picker, not a backend constraint. Expand freely.
export const currencyOptions = [
  { label: "Naira (NGN)", value: "NGN" },
  { label: "US Dollar (USD)", value: "USD" },
  { label: "Euro (EUR)", value: "EUR" },
  { label: "British Pound (GBP)", value: "GBP" },
  { label: "Canadian Dollar (CAD)", value: "CAD" },
  { label: "Australian Dollar (AUD)", value: "AUD" },
  { label: "South African Rand (ZAR)", value: "ZAR" },
  { label: "Ghanaian Cedi (GHS)", value: "GHS" },
  { label: "Kenyan Shilling (KES)", value: "KES" },
];

export const timezoneOptions = [
  { label: "UTC", value: "UTC" },
  { label: "Africa/Lagos", value: "Africa/Lagos" },
  { label: "Europe/London", value: "Europe/London" },
];

export const languageOptions = [
  { label: "English", value: "en" },
  { label: "French", value: "fr" },
  { label: "Spanish", value: "es" },
];

export const defaultLocaleOptions = [
  // --- Africa ---
  { label: "English (Nigeria)", value: "en-NG" },
  { label: "English (Ghana)", value: "en-GH" },
  { label: "English (South Africa)", value: "en-ZA" },
  { label: "French (Senegal)", value: "fr-SN" },
  { label: "French (Côte d’Ivoire)", value: "fr-CI" },
];
