/**
 * What only some themes can draw. The storefront skips a section its
 * theme doesn't know, so the editor offers and lists each one only where
 * it shows.
 */
const ADIRE_ONLY = new Set(["shopTheLook", "textColumns"]);

export const isAdire = (themeKey?: string | null) => themeKey === "adire";

export const themeDraws = (type: string, themeKey?: string | null) =>
  isAdire(themeKey) || !ADIRE_ONLY.has(type);
