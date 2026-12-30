"use client";

import * as React from "react";
import { LabeledInput } from "../helpers/helpers";
import { isWhatsapp, showWhatsapp, toWhatsapp } from "../helpers/whatsapp";

/** A WhatsApp number, typed as its owner would say it and saved with its
 *  country code. */
export function WhatsappField({
  label = "WhatsApp number",
  hint = "Type it as you normally would. For a number outside Nigeria, start with + and the country code.",
  value,
  onChange,
}: {
  label?: string;
  hint?: string;
  /** As saved: "2348035550142". */
  value: string;
  onChange: (saved: string) => void;
}) {
  // What is typed is kept while it is typed; only the saved form converts.
  const [text, setText] = React.useState(() => showWhatsapp(value));
  const wrong = text.replace(/\D/g, "").length > 9 && !isWhatsapp(text);

  return (
    <LabeledInput
      label={label}
      value={text}
      placeholder="0803 123 4567"
      inputMode="tel"
      hint={wrong ? "That doesn’t look like a full number. Check it." : hint}
      onChange={(v) => {
        setText(v);
        onChange(toWhatsapp(v));
      }}
    />
  );
}
