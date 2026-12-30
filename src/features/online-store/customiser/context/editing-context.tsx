"use client";

import * as React from "react";

/** A part of the home page open in the editor. `part` is the one picked,
 *  as the shop names it ("home:2:testimonials"). */
export type HomePart = { group: string; part?: string };

type Editing = {
  homePart: HomePart | null;
  setHomePart: (next: HomePart | null) => void;
  /** The shop's WhatsApp number, for links that open a chat. */
  whatsapp: string;
  /** Puts words on the shop as they are typed, before they are saved. */
  changeWords: (field: string, from: string, to: string) => void;
};

/** Fields are used outside the customiser too, where there is no shop. */
const EditingContext = React.createContext<Editing>({
  homePart: null,
  setHomePart: () => {},
  whatsapp: "",
  changeWords: () => {},
});

export const EditingProvider = EditingContext.Provider;
export const useEditing = () => React.useContext(EditingContext);
