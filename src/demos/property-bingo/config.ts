import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Property Desk",
  logoMark: "SP",
  primaryColor: "#3f6212",
  accentColor: "#c2410c",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  // Not a real UPI handle, so a scanned demo code can't pay anyone.
  upiId: "demo-property@example",
};

export const KINDS = ["Flat", "House", "Office", "Shop", "Plot"] as const;
export const FEATURES = ["Lift", "Parking", "Furnished", "Balcony", "Power backup", "Security guard", "Ground floor", "Near metro", "Pets allowed", "Bachelors allowed"];
/** What a customer can say about a place. The database accepts only these. */
export const ANSWERS = ["Liked", "Too costly", "Too small", "Wrong area", "Other reason"] as const;

/** What an amount can be counted in. */
export const UNITS = { rupees: 1, thousand: 1000, lakh: 100_000, crore: 10_000_000 };

export const RULES = {
  /** A place this far over the budget is still shown, with a cross. */
  over: 0.1,
  /** Days before the owner is asked again. */
  stale: 14,
  /** Places in one comparison or shortlist. The database has the same limit. */
  shortlist: 3,
};
export const LINK_HOURS = 24;
export const MAX_PRICE = 1_000_000_000;
/** In characters. Also set in the database. */
export const MAX_PHOTO = 60_000;
