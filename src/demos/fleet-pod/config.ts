import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample Roadlines",
  logoMark: "SR",
  primaryColor: "#ea580c",
  accentColor: "#18181b",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

/** The database closes a link and deletes its photo after this long. Change it in schema.sql too. */
export const LINK_HOURS = 24;
export const MAX_PACKAGES = 99999;
export const MAX_FREIGHT = 10000000;
/** The database refuses anything longer. */
export const MAX_PHOTO = 200000;
export const MAX_SIGNATURE = 8000;
