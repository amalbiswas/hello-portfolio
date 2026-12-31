import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample & Associates",
  logoMark: "S&A",
  primaryColor: "#065f46",
  accentColor: "#d97706",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

/** The paper whose photos are read. */
export const BILLS = "Purchase Bills";

/** In characters. Browser storage is small, so a photo and the number of bills are both limited. */
export const MAX_PHOTO = 120_000;
export const MAX_BILLS = 20;

export const FILINGS = {
  "GSTR-1": ["Sales Invoices", "Credit Notes"],
  "GSTR-3B": [BILLS, "Sales Invoices", "Bank Statement"],
  ITR: ["Bank Statement", "TDS Certificates"],
};

export type Filing = keyof typeof FILINGS;
