export type GoogleCalendarRow = {
  id: string;
  storeId: string;
  companyId: string;
  isActive: boolean;
  googleAccountEmail?: string | null;
  googleCalendarId?: string;
  connectedAt?: string;
  disconnectedAt?: string | null;
  lastError?: string | null;
};
