/**
 * Each sales channel's colour, the same wherever it appears: the orders
 * list, Sales by channel, traffic sources. They're theme tokens
 * (globals.css), so each has a light and a dark version. Data colours
 * only: buttons and links stay the primary blue.
 *
 * A till sale ("pos") and a walk-in order made on the order page
 * ("manual") are both Walk-in to a merchant, so they share one colour.
 */
const CHANNEL_TOKENS: Record<string, string> = {
  online: "--channel-online",
  website: "--channel-online",
  storefront: "--channel-online",
  pos: "--channel-walkin",
  manual: "--channel-walkin",
  walkin: "--channel-walkin",
  whatsapp: "--channel-whatsapp",
  instagram: "--channel-instagram",
  facebook: "--channel-facebook",
  tiktok: "--channel-tiktok",
  amazon: "--channel-amazon",
  jumia: "--channel-jumia",
  konga: "--channel-konga",
  glovo: "--channel-glovo",
  chowdeck: "--channel-chowdeck",
};

const key = (value: string | null | undefined) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

/** A channel's colour as a CSS value, e.g. `var(--channel-whatsapp)`. */
export function channelColor(channel: string | null | undefined): string {
  return `var(${CHANNEL_TOKENS[key(channel)] ?? "--channel-other"})`;
}

const SOURCE_TOKENS: Record<string, string> = {
  direct: "--source-direct",
  search: "--source-search",
  organic: "--source-search",
  google: "--source-search",
  othersearch: "--source-search",
  email: "--source-email",
  newsletter: "--source-email",
};

/**
 * Where a website visit came from: the social ones are channels too and
 * keep their colour; direct, search and email have their own. A paid ad
 * ("Instagram ad") takes the colour of the place it ran.
 */
export function sourceColor(source: string | null | undefined): string {
  const k = key(String(source ?? "").replace(/ ad$/i, ""));
  const token = SOURCE_TOKENS[k] ?? CHANNEL_TOKENS[k];
  return `var(${token ?? "--channel-other"})`;
}

const DEAL_SOURCE_TOKENS: Record<string, string> = {
  referral: "--chart-6",
  returning: "--chart-2",
  exhibition: "--chart-7",
};

/**
 * Where a deal came from, on the Follow-ups pages: WhatsApp, Instagram,
 * the website and walk-ins keep their channel colours; referrals,
 * returning customers and exhibitions take chart colours.
 */
export function dealSourceColor(source: string | null | undefined): string {
  const token = DEAL_SOURCE_TOKENS[key(source)];
  return token ? `var(${token})` : channelColor(source);
}
