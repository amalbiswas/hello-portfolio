import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand & { upiId: string } = {
  companyName: "Sample Cafe",
  logoMark: "SC",
  primaryColor: "#a8432a",
  accentColor: "#5f6d35",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
  upiId: "samplecafe@upi",
};

export const GROUPS = ["Snacks", "Meals", "Drinks"];
/** In percent. The cafe's CA decides whether GST applies. */
export const GST = 5;
export const SERVICE = 5;
/** Minutes after which the kitchen list marks an order as slow. */
export const SLOW = 15;

/** The database refuses anything beyond these. Change them in schema.sql too. */
export const LINK_HOURS = 24;
export const MAX_TABLES = 12;
export const MAX_ITEMS = 40;
export const MAX_QTY = 20;
export const MAX_LINES = 20;
export const MAX_NAME = 40;
export const MAX_PRICE = 10000;
export const MAX_NOTE = 120;
