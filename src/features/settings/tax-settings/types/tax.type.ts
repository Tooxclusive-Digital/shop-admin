export type Tax = {
  id: string;
  name: string;
  code?: string | null;

  rateBps: number; // backend canonical
  isInclusive?: boolean;
  isDefault?: boolean;
  isActive?: boolean;

  /** Which automatic channels this tax applies to. Nullable on the
   *  backend — null means "not decided" and reads as off for the
   *  website. Invoices and quotes have no flag: the merchant picks a
   *  taxId per line there, so there is nothing to gate. */
  applyToWebsite?: boolean | null;
  applyToPos?: boolean | null;

  createdAt?: string;
  updatedAt?: string;
};

// what we send to backend
export type CreateTaxInput = {
  name: string;
  code?: string | null;
  rateBps: number;
  isInclusive?: boolean;
  isDefault?: boolean;
  isActive?: boolean;

  /** Which automatic channels this tax applies to. Nullable on the
   *  backend — null means "not decided" and reads as off for the
   *  website. Invoices and quotes have no flag: the merchant picks a
   *  taxId per line there, so there is nothing to gate. */
  applyToWebsite?: boolean | null;
  applyToPos?: boolean | null;
};

export type UpdateTaxInput = Partial<CreateTaxInput>;
