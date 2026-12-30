import { parsePhoneNumberFromString } from "libphonenumber-js";

const HOME = "NG";

/** Reads a number as people here write it, or with its country code. */
function read(value: string) {
  const v = value.trim();
  if (!v) return null;
  const local = parsePhoneNumberFromString(v, HOME);
  if (local?.isValid()) return local;
  // Saved numbers have no plus: "447700900123".
  const abroad = parsePhoneNumberFromString(`+${v.replace(/\D/g, "")}`);
  return abroad?.isValid() ? abroad : null;
}

/** "0803 555 0142" as WhatsApp takes it: "2348035550142". A number still
 *  being typed is kept as its digits. */
export function toWhatsapp(value: string): string {
  const number = read(value);
  return number ? number.number.slice(1) : value.replace(/\D/g, "");
}

/** A saved number as its owner would write it. */
export function showWhatsapp(saved: string | null | undefined): string {
  if (!saved) return "";
  const number = read(saved);
  if (!number) return saved;
  return number.country === HOME
    ? number.formatNational()
    : number.formatInternational();
}

export const isWhatsapp = (value: string) => !!read(value);
