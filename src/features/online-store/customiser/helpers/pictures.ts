/**
 * False for the grey stand-ins a new shop starts with, which the storefront
 * leaves out where it can (client: themes/adire/lib/names.ts).
 */
export const isOwnPicture = (url?: string | null) =>
  !!url && !url.includes("placehold.co");
