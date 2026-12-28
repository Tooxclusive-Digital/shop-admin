/**
 * What only some themes can draw. The storefront skips a section its
 * theme doesn't know, so the editor offers and lists each one only where
 * it shows.
 */
const ONLY_IN: Record<string, string[]> = {
  shopTheLook: ["adire", "balogun"],
  getTheLook: ["calla"],
  textColumns: ["adire", "balogun"],
  shopByPrice: ["balogun"],
  bedSizeSection: ["lsahome"],
  bedLayersSection: ["lsahome"],
  beddingSetsSection: ["lsahome"],
  mattressPairSection: ["lsahome"],
  towelWallSection: ["lsahome"],
  roomTilesSection: ["lsahome"],
  homeStoresSection: ["lsahome"],
};

type ThemeKey = string | null | undefined;

export const isAdire = (themeKey: ThemeKey) => themeKey === "adire";
export const isBalogun = (themeKey: ThemeKey) => themeKey === "balogun";
export const isLsaHome = (themeKey: ThemeKey) => themeKey === "lsahome";

/** Themes with a product page of their own, which share its settings. */
export const hasOwnProductPage = (themeKey: ThemeKey) =>
  isAdire(themeKey) || isBalogun(themeKey);

/** Themes with settings for their category page. */
export const hasOwnCategoryPage = (themeKey: ThemeKey) =>
  isAdire(themeKey) || isLsaHome(themeKey);

/** Themes that can stand a product beside an image & text block. */
export const showsProductBesidePhoto = hasOwnProductPage;

export const themeDraws = (type: string, themeKey: ThemeKey) =>
  !ONLY_IN[type] || ONLY_IN[type].includes(themeKey ?? "");

export const isSuku = (themeKey: ThemeKey) => themeKey === "calla";
export const isAsiko = (themeKey: ThemeKey) => themeKey === "clair";

/** The booking themes, whose hero carries a way to book. */
export const isBookingTheme = (themeKey: ThemeKey) =>
  isSuku(themeKey) || isAsiko(themeKey);
