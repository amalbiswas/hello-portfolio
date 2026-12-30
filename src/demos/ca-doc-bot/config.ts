import type { Brand } from "../../shared/brand.ts";

export const defaultConfig: Brand = {
  companyName: "Sample & Associates",
  logoMark: "S&A",
  primaryColor: "#047857",
  accentColor: "#065f46",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

export const FILINGS = {
  "GSTR-1": ["Sales Invoices", "Credit Notes"],
  "GSTR-3B": ["Purchase Register", "Sales Invoices", "Bank Statement"],
  ITR: ["Bank Statement", "TDS Certificates"],
};

export type Filing = keyof typeof FILINGS;
