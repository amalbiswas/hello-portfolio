import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Residency",
  logoMark: "SR",
  primaryColor: "#4a3f8c",
  accentColor: "#614300",
  gstin: "",
  whatsappNumber: "",
  upiId: "sampleresidency@upi",
};

/** Slots a new facility can start with. */
export const PATTERNS: Record<string, [string, string][]> = {
  "Every hour, morning and evening": [["06:00", "07:00"], ["07:00", "08:00"], ["08:00", "09:00"], ["17:00", "18:00"], ["18:00", "19:00"], ["19:00", "20:00"], ["20:00", "21:00"]],
  "Three parts of the day": [["09:00", "13:00"], ["14:00", "18:00"], ["19:00", "23:00"]],
  "Evening only": [["18:00", "22:00"]],
};
export const JOBS = ["Electrician", "Plumber", "Doctor", "Carpenter", "Lift repair", "Pest control", "Other"];

/** The database refuses anything beyond these. Change them in schema.sql too. */
export const LINK_HOURS = 24;
export const DAYS_AHEAD = 60;
export const MAX_FACILITIES = 12;
export const MAX_TEXT = 60;
export const MAX_PRICE = 100000;
/** Keeps the list that goes to the phones short. */
export const MAX_NOTICES = 15;
export const MAX_TOWERS = 8;
export const MAX_FLOORS = 20;
export const MAX_PER_FLOOR = 8;
