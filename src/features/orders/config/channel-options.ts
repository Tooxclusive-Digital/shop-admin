import {
  FaWhatsapp,
  FaInstagram,
  FaFacebook,
  FaAmazon,
  FaGlobe,
} from "react-icons/fa6";
import { MdStorefront } from "react-icons/md";
import type { IconType } from "react-icons";

export type ChannelOption =
  | { value: string; label: string; type: "icon"; Icon: IconType; color: string }
  | { value: string; label: string; type: "image"; src: string };

// ✅ The channels a staff member can pick when creating a manual order —
// "online" and "pos" aren't here since those are set programmatically
// (storefront checkout / POS sale), never chosen from this picker.
export const MANUAL_ORDER_CHANNEL_OPTIONS: ChannelOption[] = [
  { value: "manual", label: "Walk-in", type: "icon", Icon: MdStorefront, color: "#6366f1" },
  { value: "whatsapp", label: "WhatsApp", type: "icon", Icon: FaWhatsapp, color: "#25d366" },
  { value: "instagram", label: "Instagram", type: "icon", Icon: FaInstagram, color: "#e1306c" },
  { value: "facebook", label: "Facebook", type: "icon", Icon: FaFacebook, color: "#1877f2" },
  { value: "tiktok", label: "TikTok", type: "image", src: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-5275-7010-b00c-c1a2c8e8ae8d-tiktok_3621450.png" },
  { value: "chowdeck", label: "Chowdeck", type: "image", src: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1edf-f372-70b0-9589-593ac589e774-PMuBVFDy_400x400-removebg-preview.png" },
  { value: "glovo", label: "Glovo", type: "image", src: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee1-1c01-77a3-bf28-ad7e2b3d8718-79e17f236280471.Y3JvcCwxMjczLDk5NSwyNzQsMA-removebg-preview.png" },
  { value: "jumia", label: "Jumia", type: "image", src: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-1a58-7105-842c-c45a1b0e3a87-Jumia_Group-Logo.png" },
  { value: "konga", label: "Konga", type: "image", src: "https://centa-hr.s3.eu-west-3.amazonaws.com/companies/019b40f4-a8f1-7b26-84d0-45069767fa8c/stores/019b40f5-7fce-7d21-b580-8724aa347d2b/media/files/tmp/019f1ee0-794d-7810-8c6a-52738dd9c9ca-Konga-Logo-1000-x-700-removebg-preview.png" },
  { value: "amazon", label: "Amazon", type: "icon", Icon: FaAmazon, color: "#ff9900" },
];

// ✅ Every channel an order can actually have, for display purposes (orders
// table/mobile row) — adds the two programmatic channels on top of the
// manually-pickable ones above.
export const CHANNEL_DISPLAY_OPTIONS: ChannelOption[] = [
  { value: "online", label: "Online", type: "icon", Icon: FaGlobe, color: "#00626F" },
  // Same label AND icon as "manual" — a POS-till sale is a walk-in
  // customer at the counter, same as one rung up through the
  // manual-order form, and having two different icons for one label
  // read as two different channels. The underlying value stays 'pos'
  // (backend still distinguishes the two channels), this is a
  // display-only relabel.
  { value: "pos", label: "Walk-in", type: "icon", Icon: MdStorefront, color: "#6366f1" },
  ...MANUAL_ORDER_CHANNEL_OPTIONS,
];

export const CHANNEL_OPTIONS_BY_VALUE: Record<string, ChannelOption> =
  Object.fromEntries(CHANNEL_DISPLAY_OPTIONS.map((o) => [o.value, o]));
