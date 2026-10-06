/**
 * Option names. The five presets are quick picks, not a limit: a merchant
 * can name an option anything (Shade, Length, Scent), and the storefront
 * shows whatever it's called.
 */
export const OPTION_PRESETS = [
  "Color",
  "Size",
  "Material",
  "Style",
  "Type",
] as const;

const PLAIN_PRESETS = new Set(["size", "material", "style", "type"]);

/**
 * Whether an option's values can carry a colour from the palette: colour
 * itself, and any option the merchant named themselves (a foundation
 * Shade, a Finish), where a value often is a colour. The plain presets
 * stay text. The colour is optional either way; typing still works.
 */
export function optionUsesPalette(name: string | null | undefined) {
  const n = (name ?? "").trim().toLowerCase();
  if (/colou?r/.test(n)) return true;
  return n.length > 0 && !PLAIN_PRESETS.has(n);
}
