import type { Brand } from "../../shared/brand.ts";

export type Mode = "manufacturer" | "wholesaler";
export type PaperState = "Needed" | "Ready" | "Not required";

export const PAPER_STATES: PaperState[] = ["Needed", "Ready", "Not required"];

export const STAGES: Record<Mode, string[]> = {
  manufacturer: ["Confirmed", "In production", "Quality check", "Packed", "Dispatched", "Delivered"],
  wholesaler: ["Confirmed", "Picking", "Packed", "Dispatched", "Delivered"],
};

const OPTIONAL_PAPERS = ["E-way bill", "Transporter's LR copy"];

const REQUIRED_PAPERS: Record<Mode, string[]> = {
  manufacturer: ["Buyer PO", "Test certificate", "Inspection report", "Tax invoice", "Delivery challan"],
  wholesaler: ["Buyer PO", "Tax invoice", "Delivery challan"],
};

export function startingPapers(mode: Mode): { name: string; state: PaperState }[] {
  return [
    ...REQUIRED_PAPERS[mode].map((name) => ({ name, state: "Needed" as const })),
    ...OPTIONAL_PAPERS.map((name) => ({ name, state: "Not required" as const })),
  ];
}

export const defaultConfig: Brand = {
  companyName: "Sample Industries",
  logoMark: "SI",
  primaryColor: "#1d2224",
  accentColor: "#ffc61a",
  gstin: "19AAAAA0000A1Z5",
  whatsappNumber: "",
};

/** Shorter names, so that every stage fits on one line of a phone. */
export const SHORT: Record<string, string> = { "In production": "Making", "Quality check": "Checking", Dispatched: "Sent" };
